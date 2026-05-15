/**
 * AFX Connect — Toast, Avatar, Tabs, Toggle Components
 * ============================================================
 */

import { Component } from '../../core/component.js';
import { store, dismissToast } from '../../core/store.js';

// ─── Icons ────────────────────────────────────────────────────────────────
const ICONS = {
  success: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>`,
  error: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>`,
  warning: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>`,
  info: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>`,
  close: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>`,
};

// ─── Toast Container ──────────────────────────────────────────────────────

/**
 * Mounts once at app level. Subscribes to store.toasts and renders
 * all active toasts. Auto-dismisses after each toast's duration.
 *
 * Mount at app root:
 *   const toastContainer = new ToastContainer();
 *   toastContainer.mount(document.body, { append: true });
 */
export class ToastContainer extends Component {
  static styles = '/components/base/UI.css';
  render() {
    return `<div class="afx-toast-container" aria-live="polite" aria-atomic="false"></div>`;
  }

  afterMount() {
    this.subscribe(store, 'toasts', (toasts) => this._syncToasts(toasts));
  }

  _syncToasts(toasts) {
    const container = this.el;
    if (!container) return;

    // Add new toasts
    toasts.forEach((toast) => {
      if (container.querySelector(`[data-toast-id="${toast.id}"]`)) return;

      const el = document.createElement('div');
      el.className = `afx-toast afx-toast--${toast.type}`;
      el.dataset.toastId = toast.id;
      el.setAttribute('role', 'alert');
      el.innerHTML = `
        <span class="afx-toast__icon">${ICONS[toast.type] || ''}</span>
        <span class="afx-toast__message">${Component.escape(toast.message)}</span>
        <button class="afx-toast__close" aria-label="Dismiss">${ICONS.close}</button>
      `;

      // Close button
      el.querySelector('.afx-toast__close').addEventListener('click', () => {
        this._dismiss(el, toast.id);
      });

      container.appendChild(el);

      // Animate in
      requestAnimationFrame(() => el.classList.add('afx-toast--visible'));

      // Auto-dismiss
      setTimeout(() => this._dismiss(el, toast.id), toast.duration || 4000);
    });
  }

  _dismiss(el, id) {
    el.classList.remove('afx-toast--visible');
    el.addEventListener('transitionend', () => {
      el.remove();
      dismissToast(id);
    }, { once: true });
  }
}

// ─── Avatar ───────────────────────────────────────────────────────────────

export class Avatar extends Component {
  static styles = '/components/base/UI.css';
  constructor(props = {}) {
    super({
      name: '',            // Used for initials fallback
      imageUrl: null,
      size: 'md',          // xs | sm | md | lg | xl
      online: false,
      ...props,
    });
  }

  render() {
    return Avatar.html(this.props);
  }

  /**
   * Static helper for use in other components' render() methods.
   */
  static html({ name = '', imageUrl = null, size = 'md', online = false } = {}) {
    const initials = name
      .split(' ')
      .slice(0, 2)
      .map((n) => n[0]?.toUpperCase() || '')
      .join('');

    const content = imageUrl
      ? `<img src="${Component.escape(imageUrl)}" alt="${Component.escape(name)}" class="afx-avatar__img" loading="lazy" />`
      : `<span class="afx-avatar__initials" aria-hidden="true">${initials}</span>`;

    const onlineDot = online
      ? `<span class="afx-avatar__online" aria-label="Online"></span>`
      : '';

    return `
      <div
        class="afx-avatar afx-avatar--${size}"
        title="${Component.escape(name)}"
        aria-label="${Component.escape(name)}"
        role="img"
      >
        ${content}
        ${onlineDot}
      </div>
    `;
  }
}

// ─── Tabs ─────────────────────────────────────────────────────────────────

export class Tabs extends Component {
  static styles = '/components/base/UI.css';
  constructor(props = {}) {
    super({
      tabs: [],          // [{ key, label, icon? }]
      activeKey: null,
      onChange: null,    // (key) => void
      ...props,
    });

    this.state = {
      activeKey: props.activeKey || props.tabs?.[0]?.key || null,
    };
  }

  render() {
    const { tabs } = this.props;
    const { activeKey } = this.state;

    return `
      <div class="afx-tabs" role="tablist">
        ${tabs.map((tab) => `
          <button
            class="afx-tab ${tab.key === activeKey ? 'afx-tab--active' : ''}"
            role="tab"
            aria-selected="${tab.key === activeKey}"
            data-tab-key="${tab.key}"
          >
            ${tab.icon ? `<span class="afx-tab__icon">${tab.icon}</span>` : ''}
            <span>${Component.escape(tab.label)}</span>
          </button>
        `).join('')}
      </div>
    `;
  }

  afterMount() {
    this.delegate('[data-tab-key]', 'click', (e, btn) => {
      const key = btn.dataset.tabKey;
      if (key === this.state.activeKey) return;
      this.setState({ activeKey: key });
      this.props.onChange?.(key);
    });
  }

  /** Programmatically set the active tab */
  setActive(key) {
    this.setState({ activeKey: key });
  }

  getActive() {
    return this.state.activeKey;
  }
}

// ─── Toggle / Switch ──────────────────────────────────────────────────────

export class Toggle extends Component {
  static styles = '/components/base/UI.css';
  constructor(props = {}) {
    super({
      label: '',
      description: '',
      checked: false,
      disabled: false,
      onChange: null,    // (checked) => void
      name: '',
      ...props,
    });

    this.state = { checked: props.checked || false };
  }

  render() {
    const { label, description, disabled, name } = this.props;
    const { checked } = this.state;
    const id = `afx-toggle-${this._id}`;

    return `
      <div class="afx-toggle-wrapper ${disabled ? 'afx-toggle-wrapper--disabled' : ''}">
        <div class="afx-toggle-control">
          <input
            type="checkbox"
            class="afx-toggle-input"
            id="${id}"
            name="${Component.escape(name || id)}"
            ${checked ? 'checked' : ''}
            ${disabled ? 'disabled' : ''}
            aria-checked="${checked}"
          />
          <label class="afx-toggle-track" for="${id}" aria-hidden="true">
            <span class="afx-toggle-thumb"></span>
          </label>
        </div>
        ${label ? `
          <div class="afx-toggle-labels">
            <label class="afx-toggle-label" for="${id}">${Component.escape(label)}</label>
            ${description ? `<p class="afx-toggle-desc">${Component.escape(description)}</p>` : ''}
          </div>
        ` : ''}
      </div>
    `;
  }

  afterMount() {
    const input = this.$('.afx-toggle-input');
    if (input) {
      this.on(input, 'change', (e) => {
        const checked = e.target.checked;
        this.state.checked = checked;
        this.props.onChange?.(checked);
      });
    }
  }

  /** Get current checked state */
  getValue() { return this.state.checked; }

  /** Set checked state programmatically */
  setValue(checked) {
    this.setState({ checked });
  }
}