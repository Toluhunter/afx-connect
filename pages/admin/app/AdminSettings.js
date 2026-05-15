/**
 * AFX Connect Admin — Admin Settings
 * Route: /admin/settings
 * Guards: requireAdmin
 */

import { AdminLayout } from '../../../components/layout/BaseLayout.js';
import { Tabs } from '../../../components/base/UI.js';
import { Toggle } from '../../../components/base/UI.js';
import { Input } from '../../../components/base/Input.js';
import { Button } from '../../../components/base/Button.js';
import { Avatar } from '../../../components/base/UI.js';
import { store, showToast } from '../../../core/store.js';
import { api } from '../../../api/client.js';
import { validateForm, validators } from '../../../utils/validators.js';
import { savePrefs, loadPrefs } from '../../../utils/storage.js';

const TABS = [
  { key: 'profile',   label: 'My Profile' },
  { key: 'security',  label: 'Security' },
  { key: 'platform',  label: 'Platform Config' },
  { key: 'team',      label: 'Admin Team' },
];

export default class AdminSettingsPage extends AdminLayout {
  constructor(props) {
    super({
      title: 'Settings',
      breadcrumbs: [{ label: 'Dashboard', path: '/admin' }, { label: 'Settings' }],
      ...props,
    });
    this.state = { activeTab: 'profile' };
    this._prefs = loadPrefs();
  }

  getContent() {
    return `<div id="admin-settings-inner" class="admin-settings-page"></div>`;
  }

  onContentReady() {
    this._render();
  }

  _render() {
    const inner = document.getElementById('admin-settings-inner');
    if (!inner) return;

    inner.innerHTML = `
      <div class="afx-page-header">
        <div class="afx-page-header__text">
          <h1 class="afx-page-header__title">Settings</h1>
          <p class="afx-page-header__subtitle">Manage your admin account and platform configuration.</p>
        </div>
      </div>
      <div id="settings-tabs-mount" style="margin-bottom:var(--space-5);"></div>
      <div id="settings-content"></div>
    `;

    const tabs = this.addChild(new Tabs({
      tabs: TABS,
      activeKey: this.state.activeTab,
      onChange: (key) => {
        this.state.activeTab = key;
        // Clear children except tabs
        this._children = this._children.filter((c) => c.constructor.name === 'Tabs');
        this._renderTabContent();
      },
    }));
    tabs.mount(inner.querySelector('#settings-tabs-mount'));
    this._renderTabContent();
  }

  _renderTabContent() {
    const content = document.getElementById('settings-content');
    if (!content) return;
    content.innerHTML = '';

    const { activeTab } = this.state;
    if (activeTab === 'profile')  this._renderProfile(content);
    if (activeTab === 'security') this._renderSecurity(content);
    if (activeTab === 'platform') this._renderPlatform(content);
    if (activeTab === 'team')     this._renderTeam(content);
  }

  // ── Profile ────────────────────────────────────────────────────────────

  _renderProfile(container) {
    const admin = store.currentAdmin;
    if (!admin) return;

    container.innerHTML = `
      <div class="settings-section">
        <div class="settings-section__header">
          <p class="settings-section__title">Admin Profile</p>
        </div>
        <div style="padding:var(--space-5);display:flex;align-items:center;gap:var(--space-4);border-bottom:1px solid var(--color-border-light);">
          ${Avatar.html({ name: admin.name, size: 'xl' })}
          <div>
            <p style="font-size:var(--font-size-lg);font-weight:var(--font-weight-bold);color:var(--color-text);">${this.esc(admin.name)}</p>
            <p style="font-size:var(--font-size-sm);color:var(--color-text-muted);">${this.esc(admin.email)}</p>
            <p style="font-size:var(--font-size-xs);color:var(--color-primary);margin-top:var(--space-1);text-transform:capitalize;">${this.esc(admin.role?.replace('_', ' ') || '')}</p>
          </div>
        </div>
        <div style="padding:var(--space-5);display:flex;flex-direction:column;gap:var(--space-4);">
          <div id="admin-name-mount"></div>
          <div id="admin-email-mount"></div>
          <div id="admin-save-mount" style="display:flex;justify-content:flex-end;padding-top:var(--space-2);border-top:1px solid var(--color-border-light);"></div>
        </div>
      </div>
    `;

    this._nameInput = this.addChild(new Input({
      label: 'Full name',
      value: admin.name,
      name: 'admin_name',
    }));
    this._nameInput.mount(container.querySelector('#admin-name-mount'));

    this._emailInput = this.addChild(new Input({
      type: 'email',
      label: 'Email address',
      value: admin.email,
      name: 'admin_email',
      readonly: true,
      hint: 'Email cannot be changed. Contact your system administrator.',
    }));
    this._emailInput.mount(container.querySelector('#admin-email-mount'));

    const saveBtn = this.addChild(new Button({
      label: 'Save changes',
      variant: 'primary',
      size: 'md',
      onClick: () => this._saveProfile(saveBtn),
    }));
    saveBtn.mount(container.querySelector('#admin-save-mount'));
  }

  async _saveProfile(btn) {
    const name = this._nameInput?.getValue()?.trim();
    if (!name) { this._nameInput?.setError('Name is required.'); return; }

    btn.setLoading(true);
    await new Promise((r) => setTimeout(r, 500)); // simulate
    btn.setLoading(false);

    store.currentAdmin = { ...store.currentAdmin, name };
    showToast('success', 'Profile updated.');
  }

  // ── Security ───────────────────────────────────────────────────────────

  _renderSecurity(container) {
    container.innerHTML = `
      <div class="settings-section">
        <div class="settings-section__header">
          <p class="settings-section__title">Change Password</p>
        </div>
        <div style="padding:var(--space-5);display:flex;flex-direction:column;gap:var(--space-4);">
          <div id="curr-pass-mount"></div>
          <div id="new-pass-mount"></div>
          <div id="confirm-pass-mount"></div>
          <div style="display:flex;justify-content:flex-end;padding-top:var(--space-2);border-top:1px solid var(--color-border-light);">
            <div id="pass-save-mount"></div>
          </div>
        </div>
      </div>

      <div class="settings-section">
        <div class="settings-section__header">
          <p class="settings-section__title">Two-Factor Authentication</p>
        </div>
        <div class="settings-row">
          <div class="settings-row__label-group">
            <span class="settings-row__label">Enable 2FA</span>
            <span class="settings-row__desc">Require a verification code on login.</span>
          </div>
          <div id="tfa-toggle-mount"></div>
        </div>
      </div>
    `;

    this._currPass    = this.addChild(new Input({ type: 'password', label: 'Current password',  name: 'curr_pass',    autocomplete: 'current-password' }));
    this._newPass     = this.addChild(new Input({ type: 'password', label: 'New password',       name: 'new_pass',     autocomplete: 'new-password' }));
    this._confirmPass = this.addChild(new Input({ type: 'password', label: 'Confirm new password', name: 'confirm_pass', autocomplete: 'new-password' }));

    this._currPass.mount(container.querySelector('#curr-pass-mount'));
    this._newPass.mount(container.querySelector('#new-pass-mount'));
    this._confirmPass.mount(container.querySelector('#confirm-pass-mount'));

    const savePassBtn = this.addChild(new Button({
      label: 'Update password',
      variant: 'primary',
      size: 'md',
      onClick: () => this._changePassword(savePassBtn),
    }));
    savePassBtn.mount(container.querySelector('#pass-save-mount'));

    const tfaToggle = this.addChild(new Toggle({
      checked: this._prefs.admin_2fa || false,
      onChange: (val) => {
        savePrefs({ admin_2fa: val });
        showToast('info', val ? '2FA will be enforced on next login.' : '2FA disabled.');
      },
    }));
    tfaToggle.mount(container.querySelector('#tfa-toggle-mount'));
  }

  async _changePassword(btn) {
    const curr    = this._currPass?.getValue();
    const newPass = this._newPass?.getValue();
    const confirm = this._confirmPass?.getValue();

    if (!curr)    { this._currPass?.setError('Required.'); return; }

    const { valid, errors } = validateForm(
      { newPass, confirm },
      {
        newPass: validators.password,
        confirm: (v) => validators.confirmPassword(v, newPass),
      }
    );

    this._newPass?.setError(errors.newPass || '');
    this._confirmPass?.setError(errors.confirm || '');
    if (!valid) return;

    btn.setLoading(true);
    await new Promise((r) => setTimeout(r, 600));
    btn.setLoading(false);

    this._currPass?.setValue('');
    this._newPass?.setValue('');
    this._confirmPass?.setValue('');
    showToast('success', 'Password updated successfully.');
  }

  // ── Platform Config ────────────────────────────────────────────────────

  _renderPlatform(container) {
    const configs = [
      { key: 'platform_maintenance',    label: 'Maintenance Mode',          desc: 'Take the platform offline for maintenance. Citizens will see a maintenance page.', default: false },
      { key: 'platform_user_signups',   label: 'Allow New Registrations',   desc: 'When off, new citizens cannot create accounts.', default: true },
      { key: 'platform_chat_open',      label: 'Enable Community Chat',     desc: 'Allow citizens to send support tickets.', default: true },
      { key: 'platform_reels_enabled',  label: 'Enable Reels',              desc: 'Show the Reels section to citizens.', default: true },
      { key: 'platform_adverts_shown',  label: 'Show Adverts to Citizens',  desc: 'Display active ad campaigns in the web app.', default: true },
      { key: 'platform_email_notifs',   label: 'Email Notifications (admin)',desc: 'Receive email alerts for new tickets and flagged content.', default: false },
    ];

    container.innerHTML = `
      <div class="settings-section">
        <div class="settings-section__header">
          <p class="settings-section__title">Platform Configuration</p>
        </div>
        ${configs.map((c, i) => `
          <div class="settings-row ${i < configs.length - 1 ? '' : ''}">
            <div class="settings-row__label-group">
              <span class="settings-row__label">${this.esc(c.label)}</span>
              <span class="settings-row__desc">${this.esc(c.desc)}</span>
            </div>
            <div id="config-toggle-${c.key}"></div>
          </div>
        `).join('')}
      </div>
    `;

    configs.forEach((c) => {
      const toggle = this.addChild(new Toggle({
        checked: this._prefs[c.key] !== undefined ? this._prefs[c.key] : c.default,
        onChange: (val) => {
          savePrefs({ [c.key]: val });
          showToast('success', `${c.label} ${val ? 'enabled' : 'disabled'}.`);
        },
      }));
      toggle.mount(container.querySelector(`#config-toggle-${c.key}`));
    });
  }

  // ── Admin Team ─────────────────────────────────────────────────────────

  _renderTeam(container) {
    // Mock admin list (in real mode, this would call an API endpoint)
    const admins = [
      { id: 101, name: 'Oluwaseun Adeyemi', email: 'admin@afx.gov.ng',  role: 'super_admin', lastLogin: '2025-05-13T08:00:00Z' },
      { id: 102, name: 'Chidi Okafor',      email: 'chidi@afx.gov.ng',  role: 'admin',       lastLogin: '2025-05-12T14:30:00Z' },
      { id: 103, name: 'Blessing Eze',      email: 'blessing@afx.gov.ng',role: 'moderator',   lastLogin: '2025-05-11T09:15:00Z' },
    ];

    const currentAdminId = store.currentAdmin?.id;

    container.innerHTML = `
      <div class="settings-section">
        <div class="settings-section__header" style="display:flex;align-items:center;justify-content:space-between;">
          <p class="settings-section__title">Admin Team (${admins.length})</p>
          <button class="afx-btn afx-btn--secondary afx-btn--sm" disabled title="Invite feature coming soon">
            + Invite admin
          </button>
        </div>
        ${admins.map((a) => `
          <div class="settings-row">
            <div style="display:flex;align-items:center;gap:var(--space-3);">
              ${Avatar.html({ name: a.name, size: 'md' })}
              <div>
                <p style="font-size:var(--font-size-sm);font-weight:var(--font-weight-semibold);color:var(--color-text);">
                  ${this.esc(a.name)}
                  ${a.id === currentAdminId ? `<span style="font-size:var(--font-size-xs);color:var(--color-primary);font-weight:400;margin-left:4px;">(you)</span>` : ''}
                </p>
                <p style="font-size:var(--font-size-xs);color:var(--color-text-muted);">${this.esc(a.email)}</p>
              </div>
            </div>
            <div style="display:flex;align-items:center;gap:var(--space-3);">
              <span style="font-size:var(--font-size-xs);color:var(--color-text-muted);text-transform:capitalize;">
                ${a.role.replace('_', ' ')}
              </span>
              ${a.id !== currentAdminId && a.role !== 'super_admin'
                ? `<button class="afx-btn afx-btn--danger afx-btn--sm" disabled title="Remove feature coming soon">Remove</button>`
                : ''
              }
            </div>
          </div>
        `).join('')}
      </div>
    `;
  }
}
