/**
 * AFX Connect — Admin Login Page
 * Route: /admin/login
 * ============================================================
 * Completely separate from the citizen login.
 * No redirect hints to citizens — if a citizen hits /admin,
 * requireAdmin bounces them to /home (not here).
 * Only admins who know this URL should ever see it.
 */

import { Component } from '../../../core/component.js';
import { Input } from '../../../components/base/Input.js';
import { Button } from '../../../components/base/Button.js';
import { store, showToast } from '../../../core/store.js';
import { router } from '../../../core/router.js';
import { api } from '../../../api/client.js';
import { validateForm, validators } from '../../../utils/validators.js';
import { saveSession } from '../../../utils/storage.js';

export default class AdminLoginPage extends Component {
  // static styles = '/pages/admin/auth/AdminLogin.css';
  constructor(props) {
    super(props);
    this._emailInput = null;
    this._passInput  = null;
    this._submitBtn  = null;
  }

  render() {
    return `
      <div class="admin-login-shell">
        <div class="admin-login-card">

          <!-- Logo + Brand -->
          <div class="admin-login__brand">
            <svg width="44" height="44" viewBox="0 0 32 32" fill="none" aria-hidden="true">
              <rect width="32" height="32" rx="8" fill="#068927"/>
              <path d="M8 20l6-8 4 5 3-4 5 7" stroke="white" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
            <div class="admin-login__brand-text">
              <span class="admin-login__brand-name">AFX Connect</span>
              <span class="admin-login__brand-sub">Administration Portal</span>
            </div>
          </div>

          <!-- Heading -->
          <div class="admin-login__heading">
            <h1 class="admin-login__title">Admin Sign In</h1>
            <p class="admin-login__subtitle">Authorised personnel only.</p>
          </div>

          <!-- Form -->
          <div class="admin-login__form" id="admin-login-form"></div>

          <!-- Demo hint -->
          <div class="login-demo-hint">
            <p class="login-demo-hint__label">Demo credentials</p>
            <p class="login-demo-hint__val">Email: <strong>admin@afx.gov.ng</strong></p>
            <p class="login-demo-hint__val">Password: <strong>admin123</strong></p>
          </div>

        </div>
      </div>
    `;
  }

  afterMount() {
    const form = this.$('#admin-login-form');
    if (!form) return;

    // Email
    this._emailInput = this.addChild(new Input({
      type: 'email',
      label: 'Email address',
      placeholder: 'you@afx.gov.ng',
      name: 'email',
      required: true,
      autocomplete: 'email',
      onEnter: () => this._handleSubmit(),
    }));
    const emailWrap = document.createElement('div');
    form.appendChild(emailWrap);
    this._emailInput.mount(emailWrap);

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
    form.appendChild(passWrap);
    this._passInput.mount(passWrap);

    // Submit
    this._submitBtn = this.addChild(new Button({
      label: 'Sign in',
      variant: 'primary',
      size: 'lg',
      fullWidth: true,
      type: 'submit',
      onClick: () => this._handleSubmit(),
    }));
    const btnWrap = document.createElement('div');
    btnWrap.style.marginTop = 'var(--space-2)';
    form.appendChild(btnWrap);
    this._submitBtn.mount(btnWrap);
  }

  async _handleSubmit() {
    const email    = this._emailInput?.getValue()?.trim();
    const password = this._passInput?.getValue();

    const { valid, errors } = validateForm(
      { email, password },
      {
        email:    validators.email,
        password: (v) => v ? { valid: true, message: '' } : { valid: false, message: 'Password is required.' },
      }
    );

    this._emailInput?.setError(errors.email || '');
    this._passInput?.setError(errors.password || '');
    if (!valid) return;

    this._submitBtn.setLoading(true);
    const res = await api.auth.adminLogin({ email, password });
    this._submitBtn.setLoading(false);

    if (res.error) {
      this._passInput.setError('Incorrect email or password.');
      return;
    }

    const { token, admin, role } = res.data;
    store.isAuthenticated = true;
    store.role            = role;
    store.authToken       = token;
    store.currentAdmin    = admin;

    saveSession({ token, role, admin });

    showToast('success', `Welcome, ${admin.name.split(' ')[0]}.`);
    router.replace('/admin');
  }
}
