/**
 * AFX Connect — Settings Page
 * Route: /settings
 * Guards: requireAuth + requireCitizen
 * ============================================================
 * Tabs: Edit Profile | Notifications | Privacy & Security | Language
 */

import { Component } from '../../../core/component.js';
import { WebLayout } from '../../../components/layout/BaseLayout.js';
import { Tabs } from '../../../components/base/UI.js';
import { Toggle } from '../../../components/base/UI.js';
import { Input } from '../../../components/base/Input.js';
import { Button } from '../../../components/base/Button.js';
import { store, showToast } from '../../../core/store.js';
import { router } from '../../../core/router.js';
import { api } from '../../../api/client.js';
import { savePrefs, loadPrefs, clearSession } from '../../../utils/storage.js';
import { validateForm, validators } from '../../../utils/validators.js';

const TABS = [
  { key: 'profile',   label: 'Edit Profile' },
  { key: 'notifs',    label: 'Notifications' },
  { key: 'privacy',   label: 'Privacy & Security' },
  { key: 'language',  label: 'Language' },
];

export default class SettingsPage extends WebLayout {
  static styles = '/pages/web/app/AppPages.css';
  constructor(props) {
    super({ title: 'Settings', ...props });
    this.state = { activeTab: 'profile', saving: false };
    this._prefs = loadPrefs();
  }

  getContent() {
    return `<div id="settings-inner" class="settings-page"></div>`;
  }

  async afterMount() {
    super.afterMount();
    this._render();
  }

  _render() {
    const inner = document.getElementById('settings-inner');
    if (!inner) return;

    inner.innerHTML = `
      <div class="afx-page-header">
        <div class="afx-page-header__text">
          <h1 class="afx-page-header__title">Settings</h1>
          <p class="afx-page-header__subtitle">Manage your account and preferences.</p>
        </div>
      </div>

      <div id="tabs-mount"></div>
      <div id="tab-content" class="settings-tab-content"></div>
    `;

    // Mount tabs
    const tabsMount = inner.querySelector('#tabs-mount');
    const tabs = this.addChild(new Tabs({
      tabs: TABS,
      activeKey: this.state.activeTab,
      onChange: (key) => {
        this.state.activeTab = key;
        this._renderTabContent();
      },
    }));
    tabs.mount(tabsMount);

    this._renderTabContent();
  }

  _renderTabContent() {
    const content = document.getElementById('tab-content');
    if (!content) return;
    content.innerHTML = '';

    // Unmount previous tab children (keep tabs component)
    this._children = this._children.filter((c) => c.constructor.name === 'Tabs');

    const { activeTab } = this.state;
    if (activeTab === 'profile')  this._renderProfileTab(content);
    if (activeTab === 'notifs')   this._renderNotifsTab(content);
    if (activeTab === 'privacy')  this._renderPrivacyTab(content);
    if (activeTab === 'language') this._renderLanguageTab(content);
  }

  // ── Profile Tab ───────────────────────────────────────────────────────

  _renderProfileTab(container) {
    const user = store.currentUser;

    container.innerHTML = `
      <div class="settings-section">
        <div class="settings-section__header">
          <p class="settings-section__title">Personal Information</p>
        </div>
        <div style="padding: var(--space-5)">
          <div id="name-mount"></div>
        </div>
        <div style="padding: 0 var(--space-5)">
          <div id="phone-mount"></div>
        </div>
        <div style="padding: var(--space-5)">
          <div id="lga-info" class="settings-row">
            <div class="settings-row__label-group">
              <span class="settings-row__label">Local Government Area</span>
              <span class="settings-row__desc">Your connected LGA determines the content you see.</span>
            </div>
            <div class="settings-row__value">
              ${this.esc(user?.lgaName || 'Not set')}
              <a href="/select-lga" class="afx-btn afx-btn--ghost afx-btn--sm">Change</a>
            </div>
          </div>
        </div>
        <div style="padding: var(--space-5); padding-top: 0;">
          <div id="save-profile-mount"></div>
        </div>
      </div>
    `;

    // Name input
    this._nameInput = this.addChild(new Input({
      label: 'Full name',
      value: user?.name || '',
      name: 'name',
    }));
    this._nameInput.mount(container.querySelector('#name-mount'));

    // Phone (readonly)
    this._phoneInput = this.addChild(new Input({
      type: 'phone',
      label: 'Phone number',
      value: user?.phone?.replace('+234', '0') || '',
      name: 'phone',
      readonly: true,
      hint: 'Phone number cannot be changed. Contact support if needed.',
    }));
    this._phoneInput.mount(container.querySelector('#phone-mount'));

    // Save button
    const saveBtn = this.addChild(new Button({
      label: 'Save changes',
      variant: 'primary',
      size: 'md',
      onClick: () => this._saveProfile(saveBtn),
    }));
    saveBtn.mount(container.querySelector('#save-profile-mount'));
  }

  async _saveProfile(btn) {
    const name = this._nameInput?.getValue()?.trim();
    const { valid, errors } = validateForm({ name }, { name: validators.name });
    this._nameInput?.setError(errors.name || '');
    if (!valid) return;

    btn.setLoading(true);
    const res = await api.users.updateProfile({ name });
    btn.setLoading(false);

    if (res.error) { showToast('error', res.error.message); return; }
    store.currentUser = { ...store.currentUser, name };
    showToast('success', 'Profile updated successfully.');
  }

  // ── Notifications Tab ─────────────────────────────────────────────────

  _renderNotifsTab(container) {
    const prefs = this._prefs;

    container.innerHTML = `
      <div class="settings-section">
        <div class="settings-section__header">
          <p class="settings-section__title">Notification Preferences</p>
        </div>
        <div id="notif-toggles"></div>
      </div>
    `;

    const togglesMount = container.querySelector('#notif-toggles');
    const settings = [
      { key: 'notif_official',  label: 'Official Announcements', desc: 'News and updates from your LGA.', default: true },
      { key: 'notif_community', label: 'Community Updates',       desc: 'Replies to your posts and chats.', default: true },
      { key: 'notif_security',  label: 'Security Alerts',         desc: 'Important safety notices.',       default: true },
      { key: 'notif_events',    label: 'Events',                  desc: 'LGA events and programmes.',      default: false },
      { key: 'notif_trending',  label: 'Trending News',           desc: 'When a story goes viral in your LGA.', default: false },
    ];

    settings.forEach((s) => {
      const row = document.createElement('div');
      row.className = 'settings-row';
      row.innerHTML = `
        <div class="settings-row__label-group">
          <span class="settings-row__label">${this.esc(s.label)}</span>
          <span class="settings-row__desc">${this.esc(s.desc)}</span>
        </div>
        <div id="toggle-${s.key}"></div>
      `;
      togglesMount.appendChild(row);

      const toggle = this.addChild(new Toggle({
        checked: prefs[s.key] !== undefined ? prefs[s.key] : s.default,
        onChange: (val) => {
          this._prefs[s.key] = val;
          savePrefs({ [s.key]: val });
        },
      }));
      toggle.mount(row.querySelector(`#toggle-${s.key}`));
    });
  }

  // ── Privacy Tab ───────────────────────────────────────────────────────

  _renderPrivacyTab(container) {
    container.innerHTML = `
      <div class="settings-section">
        <div class="settings-section__header">
          <p class="settings-section__title">Security</p>
        </div>
        <div class="settings-row settings-row--clickable" id="change-password-row" tabindex="0">
          <div class="settings-row__label-group">
            <span class="settings-row__label">Change Password</span>
            <span class="settings-row__desc">Update your account password.</span>
          </div>
          <span class="settings-row__chevron">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
              <polyline points="9 18 15 12 9 6"/>
            </svg>
          </span>
        </div>
        <div class="settings-row settings-row--clickable" id="active-sessions-row" tabindex="0">
          <div class="settings-row__label-group">
            <span class="settings-row__label">Active Sessions</span>
            <span class="settings-row__desc">View and manage devices where you're signed in.</span>
          </div>
          <span class="settings-row__chevron">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
              <polyline points="9 18 15 12 9 6"/>
            </svg>
          </span>
        </div>
      </div>

      <div class="settings-section">
        <div class="settings-section__header">
          <p class="settings-section__title" style="color: var(--color-error)">Danger Zone</p>
        </div>
        <div class="settings-danger-zone">
          <p style="font-size: var(--font-size-sm); color: var(--color-text-muted);">
            Deleting your account is permanent and cannot be undone. All your data will be removed.
          </p>
          <div id="delete-btn-mount"></div>
        </div>
      </div>
    `;

    // Change password → same flow as forgot password
    this.on(container.querySelector('#change-password-row'), 'click', () => {
      router.push('/forgot-password');
    });

    // Delete account button
    const deleteBtn = this.addChild(new Button({
      label: 'Delete my account',
      variant: 'danger',
      size: 'md',
      onClick: () => {
        if (confirm('Are you absolutely sure? This action cannot be undone.')) {
          showToast('info', 'Account deletion request submitted. You will receive a confirmation.');
        }
      },
    }));
    deleteBtn.mount(container.querySelector('#delete-btn-mount'));
  }

  // ── Language Tab ──────────────────────────────────────────────────────

  _renderLanguageTab(container) {
    const langs = [
      { code: 'en', label: 'English', native: 'English' },
      { code: 'yo', label: 'Yoruba',  native: 'Yorùbá' },
      { code: 'ig', label: 'Igbo',    native: 'Igbo' },
      { code: 'ha', label: 'Hausa',   native: 'Hausa' },
      { code: 'pcm', label: 'Pidgin English', native: 'Naija' },
    ];

    const current = this._prefs.language || 'en';

    container.innerHTML = `
      <div class="settings-section">
        <div class="settings-section__header">
          <p class="settings-section__title">Display Language</p>
        </div>
        ${langs.map((l) => `
          <div class="settings-row settings-row--clickable" data-lang="${l.code}" tabindex="0">
            <div class="settings-row__label-group">
              <span class="settings-row__label">${this.esc(l.native)}</span>
              <span class="settings-row__desc">${this.esc(l.label)}</span>
            </div>
            ${l.code === current
              ? `<span style="color: var(--color-primary)">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                    <polyline points="20 6 9 17 4 12"/>
                  </svg>
                </span>`
              : ''
            }
          </div>
        `).join('')}

        <div class="settings-row">
          <p style="font-size: var(--font-size-xs); color: var(--color-text-muted);">
            Full multi-language support coming soon. Currently English only.
          </p>
        </div>
      </div>
    `;

    this.delegate('[data-lang]', 'click', (e, el) => {
      const lang = el.dataset.lang;
      this._prefs.language = lang;
      savePrefs({ language: lang });
      this._renderTabContent();
    });
  }
}
