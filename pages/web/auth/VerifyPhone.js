/**
 * AFX Connect — Phone Verification Page
 * Route: /verify-phone
 * OTP: 4 digits
 * ============================================================
 */

import { Component } from '../../../core/component.js';
import { OTPInput } from '../../../components/base/Forms.js';
import { Button } from '../../../components/base/Button.js';
import { AuthLayout } from './_AuthLayout.js';
import { router } from '../../../core/router.js';
import { api } from '../../../api/client.js';
import { showToast } from '../../../core/store.js';

export default class VerifyPhonePage extends Component {
  static styles = '/pages/web/auth/_AuthLayout.css';
  constructor(props) {
    super(props);
    this._otpInput = null;
    this._submitBtn = null;
    this._resendBtn = null;
    this._resendTimer = null;
    this.state = { resendCooldown: 60 };

    this._userId = parseInt(sessionStorage.getItem('afx_pending_user_id') || '0', 10);
    this._phone = sessionStorage.getItem('afx_pending_phone') || '';
  }

  render() {
    const maskedPhone = this._phone
      ? this._phone.replace(/(\+234|0)(\d{3})(\d{4})(\d{4})/, '$1 $2 **** $4')
      : 'your phone';

    return AuthLayout.wrap({
      title: 'Verify your phone',
      subtitle: `We sent a 4-digit code to ${maskedPhone}. Enter it below.`,
      narrow: true,
      content: `
        <div class="verify-page">
          <div id="otp-mount"></div>
          <div id="submit-mount" class="auth-form__submit"></div>
          <div class="verify-page__resend">
            <span class="verify-page__resend-label">Didn't receive a code?</span>
            <div id="resend-mount"></div>
          </div>
          <p class="verify-page__hint">Hint: use <strong>1234</strong> for demo.</p>
        </div>
      `,
      footer: `<a href="/signup">← Back to sign up</a>`,
    });
  }

  afterMount() {
    // Guard — must have a pending userId
    if (!this._userId) {
      router.replace('/signup');
      return;
    }

    // OTP input
    this._otpInput = this.addChild(new OTPInput({
      length: 4,
      onComplete: () => this._handleVerify(),
    }));
    this._otpInput.mount(this.$('#otp-mount'));

    // Submit button
    this._submitBtn = this.addChild(new Button({
      label: 'Verify phone',
      variant: 'primary',
      size: 'lg',
      fullWidth: true,
      onClick: () => this._handleVerify(),
    }));
    this._submitBtn.mount(this.$('#submit-mount'));

    // Resend button
    this._resendBtn = this.addChild(new Button({
      label: `Resend code (${this.state.resendCooldown}s)`,
      variant: 'ghost',
      size: 'sm',
      disabled: true,
      onClick: () => this._handleResend(),
    }));
    this._resendBtn.mount(this.$('#resend-mount'));

    // Start countdown
    this._startResendTimer();
  }

  async _handleVerify() {
    const otp = this._otpInput.getValue();
    if (otp.length < 4) {
      this._otpInput.setError('Please enter the complete 4-digit code.');
      return;
    }

    this._submitBtn.setLoading(true);
    const res = await api.auth.verifyPhone({ userId: this._userId, otp });
    this._submitBtn.setLoading(false);

    if (res.error) {
      this._otpInput.setError(res.error.message);
      this._otpInput.clear();
      return;
    }

    // Clean up temp session storage
    sessionStorage.removeItem('afx_pending_user_id');
    sessionStorage.removeItem('afx_pending_phone');

    router.replace('/verification-success');
  }

  async _handleResend() {
    this._resendBtn.setDisabled(true);
    const res = await api.auth.resendOtp({ userId: this._userId, type: 'phone' });

    if (res.error) {
      showToast('error', res.error.message);
      return;
    }

    showToast('success', 'A new code has been sent to your phone.');
    this.setState({ resendCooldown: 60 });
    this._startResendTimer();
  }

  _startResendTimer() {
    clearInterval(this._resendTimer);
    this._resendTimer = setInterval(() => {
      const remaining = this.state.resendCooldown - 1;
      this.setState({ resendCooldown: remaining });
      if (remaining <= 0) {
        clearInterval(this._resendTimer);
        this._resendBtn.setLabel('Resend code');
        this._resendBtn.setDisabled(false);
      } else {
        this._resendBtn.setLabel(`Resend code (${remaining}s)`);
      }
    }, 1000);
  }

  beforeUnmount() {
    clearInterval(this._resendTimer);
  }
}