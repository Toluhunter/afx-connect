/**
 * AFX Connect — Sign Up Page
 * Route: /signup
 * ============================================================
 */

import { Component } from '../../../core/component.js';
import { Input } from '../../../components/base/Input.js';
import { Button } from '../../../components/base/Button.js';
import { Dropdown } from '../../../components/base/Forms.js';
import { AuthLayout } from './_AuthLayout.js';
import { store } from '../../../core/store.js';
import { router } from '../../../core/router.js';
import { api } from '../../../api/client.js';
import { validateForm, validators } from '../../../utils/validators.js';
import { saveSession } from '../../../utils/storage.js';
import { showToast } from '../../../core/store.js';

export default class SignupPage extends Component {
  static styles = '/pages/web/auth/_AuthLayout.css';
  constructor(props) {
    super(props);
    this.state = {
      lgaOptions: [],
      loading: false,
    };
    // Child component refs
    this._nameInput = null;
    this._phoneInput = null;
    this._passInput = null;
    this._lgaDropdown = null;
    this._submitBtn = null;
  }

  render() {
    return AuthLayout.wrap({
      title: 'Create your account',
      subtitle: 'Join your LGA community — it takes less than 2 minutes.',
      content: `<div id="signup-form-mount"></div>`,
      footer: `Already have an account? <a href="/login">Log in</a>`,
    });
  }

  afterMount() {
    this._mountForm();
    this._loadLGAs();
  }

  _mountForm() {
    const mount = this.$('#signup-form-mount');
    if (!mount) return;

    // Name input
    this._nameInput = this.addChild(new Input({
      label: 'Full name',
      placeholder: 'e.g. Adaeze Okonkwo',
      name: 'name',
      required: true,
      autocomplete: 'name',
    }));
    const nameWrap = document.createElement('div');
    mount.appendChild(nameWrap);
    this._nameInput.mount(nameWrap);

    // Phone input
    this._phoneInput = this.addChild(new Input({
      type: 'phone',
      label: 'Phone number',
      placeholder: '0801 234 5678',
      name: 'phone',
      required: true,
      autocomplete: 'tel',
    }));
    const phoneWrap = document.createElement('div');
    mount.appendChild(phoneWrap);
    this._phoneInput.mount(phoneWrap);

    // Password input
    this._passInput = this.addChild(new Input({
      type: 'password',
      label: 'Password',
      placeholder: 'Minimum 8 characters',
      name: 'password',
      required: true,
      hint: 'Must contain at least one letter and one number.',
      autocomplete: 'new-password',
    }));
    const passWrap = document.createElement('div');
    mount.appendChild(passWrap);
    this._passInput.mount(passWrap);

    // LGA dropdown
    this._lgaDropdown = this.addChild(new Dropdown({
      label: 'Local Government Area',
      placeholder: 'Select your LGA',
      options: [],
      searchable: true,
    }));
    const lgaWrap = document.createElement('div');
    mount.appendChild(lgaWrap);
    this._lgaDropdown.mount(lgaWrap);

    // Submit button
    this._submitBtn = this.addChild(new Button({
      label: 'Create account',
      variant: 'primary',
      size: 'lg',
      fullWidth: true,
      onClick: () => this._handleSubmit(),
    }));
    const btnWrap = document.createElement('div');
    btnWrap.className = 'auth-form__submit';
    mount.appendChild(btnWrap);
    this._submitBtn.mount(btnWrap);

    // Terms notice
    const terms = document.createElement('p');
    terms.className = 'signup-terms';
    terms.innerHTML = `By creating an account you agree to our <a href="#" data-external>Terms of Service</a> and <a href="#" data-external>Privacy Policy</a>.`;
    mount.appendChild(terms);
  }

  async _loadLGAs() {
    const res = await api.lgas.getAll();
    if (res.data) {
      store.lgaList = res.data;
      const options = res.data.map((l) => ({ value: l.id, label: l.name }));
      this._lgaDropdown?.update({ options });
    }
  }

  async _handleSubmit() {
    // Collect values
    const name = this._nameInput?.getValue()?.trim();
    const rawPhone = this._phoneInput?.getValue()?.trim();
    const password = this._passInput?.getValue();
    const lgaId = this._lgaDropdown?.getValue();

    // Normalise phone: prepend +234 if starts with 0
    const phone = rawPhone?.startsWith('0')
      ? '+234' + rawPhone.slice(1)
      : rawPhone;

    // Validate
    const { valid, errors } = validateForm(
      { name, phone, password, lgaId },
      {
        name: (v) => validators.name(v),
        phone: (v) => validators.phone(v),
        password: (v) => validators.password(v),
        lgaId: (v) => v ? { valid: true, message: '' } : { valid: false, message: 'Please select your LGA.' },
      }
    );

    // Show inline errors
    this._nameInput?.setError(errors.name || '');
    this._phoneInput?.setError(errors.phone || '');
    this._passInput?.setError(errors.password || '');
    this._lgaDropdown?.setError(errors.lgaId || '');

    if (!valid) return;

    // Submit
    this._submitBtn.setLoading(true);

    const res = await api.auth.register({ name, phone, password, lgaId: Number(lgaId) });

    this._submitBtn.setLoading(false);

    if (res.error) {
      if (res.error.code === 'PHONE_TAKEN') {
        this._phoneInput.setError(res.error.message);
      } else {
        showToast('error', res.error.message);
      }
      return;
    }

    // Store userId temporarily for OTP verification
    sessionStorage.setItem('afx_pending_user_id', String(res.data.userId));
    sessionStorage.setItem('afx_pending_phone', phone);

    showToast('success', 'Account created! Check your phone for a verification code.');
    router.push('/verify-phone');
  }
}