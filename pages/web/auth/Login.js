/**
 * AFX Connect — Login Page
 * Route: /login
 * ============================================================
 */

import { Component } from '../../../core/component.js';
import { Input } from '../../../components/base/Input.js';
import { Button } from '../../../components/base/Button.js';
import { AuthLayout } from './_AuthLayout.js';
import { store, showToast } from '../../../core/store.js';
import { router } from '../../../core/router.js';
import { api } from '../../../api/client.js';
import { validateForm, validators } from '../../../utils/validators.js';
import { saveSession } from '../../../utils/storage.js';

export default class LoginPage extends Component {
  static styles = '/pages/web/auth/_AuthLayout.css';
  constructor(props) {
    super(props);
    this._phoneInput = null;
    this._passInput = null;
    this._submitBtn = null;
  }

  render() {
    return AuthLayout.wrap({
      title: 'Welcome back',
      subtitle: 'Sign in to your AFX Connect account.',
      content: `<div id="login-form-mount"></div>`,
      footer: `Don't have an account? <a href="/signup">Sign up free</a>`,
    });
  }

  afterMount() {
    const mount = this.$('#login-form-mount');
    if (!mount) return;

    // Phone
    this._phoneInput = this.addChild(new Input({
      type: 'phone',
      label: 'Phone number',
      placeholder: '0801 234 5678',
      name: 'phone',
      required: true,
      autocomplete: 'tel',
      onEnter: () => this._handleSubmit(),
    }));
    const phoneWrap = document.createElement('div');
    mount.appendChild(phoneWrap);
    this._phoneInput.mount(phoneWrap);

    // Password
    this._passInput = this.addChild(new Input({
      type: 'password',
      label: 'Password',
      placeholder: 'Enter your password',
      name: 'password',
      required: true,
      autocomplete: 'current-password',
      onEnter: () => this._handleSubmit(),
    }));
    const passWrap = document.createElement('div');
    mount.appendChild(passWrap);
    this._passInput.mount(passWrap);

    // Forgot password link
    const forgot = document.createElement('div');
    forgot.className = 'login-forgot';
    forgot.innerHTML = `<a href="/forgot-password" class="login-forgot__link">Forgot password?</a>`;
    mount.appendChild(forgot);

    // Submit
    this._submitBtn = this.addChild(new Button({
      label: 'Sign in',
      variant: 'primary',
      size: 'lg',
      fullWidth: true,
      onClick: () => this._handleSubmit(),
    }));
    const btnWrap = document.createElement('div');
    btnWrap.className = 'auth-form__submit';
    mount.appendChild(btnWrap);
    this._submitBtn.mount(btnWrap);

    // Demo hint (mock mode only)
    const demo = document.createElement('div');
    demo.className = 'login-demo-hint';
    demo.innerHTML = `
      <p class="login-demo-hint__label">Demo credentials</p>
      <p class="login-demo-hint__val">Phone: <strong>+2348031234567</strong></p>
      <p class="login-demo-hint__val">Password: <strong>password1</strong></p>
    `;
    mount.appendChild(demo);
  }

  async _handleSubmit() {
    const rawPhone = this._phoneInput?.getValue()?.trim();
    const password = this._passInput?.getValue();

    const phone = rawPhone?.startsWith('0') ? '+234' + rawPhone.slice(1) : rawPhone;

    const { valid, errors } = validateForm(
      { phone, password },
      {
        phone: (v) => validators.phone(v),
        password: (v) => v ? { valid: true, message: '' } : { valid: false, message: 'Password is required.' },
      }
    );

    this._phoneInput?.setError(errors.phone || '');
    this._passInput?.setError(errors.password || '');

    if (!valid) return;

    this._submitBtn.setLoading(true);
    const res = await api.auth.login({ phone, password });
    this._submitBtn.setLoading(false);

    if (res.error) {
      if (res.error.code === 'INVALID_CREDENTIALS') {
        this._passInput.setError('Incorrect phone number or password.');
      } else {
        showToast('error', res.error.message);
      }
      return;
    }

    // Hydrate store
    const { token, user, role } = res.data;
    store.isAuthenticated = true;
    store.role = role;
    store.authToken = token;
    store.currentUser = user;
    store.currentLGA = { id: user.lgaId, name: user.lgaName };

    // Persist session
    saveSession({ token, role, user });

    showToast('success', `Welcome back, ${user.name.split(' ')[0]}!`);
    router.replace('/home');
  }
}