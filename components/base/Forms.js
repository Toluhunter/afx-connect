/**
 * AFX Connect — OTPInput, Dropdown, FileUpload, ProgressBar, ChatBubble
 * ============================================================
 */

import { Component } from '../../core/component.js';
import { timeAgo } from '../../utils/date.js';

// ─── OTP Input ────────────────────────────────────────────────────────────

/**
 * 4-digit or 6-digit OTP input with auto-focus progression.
 *
 * Usage:
 *   const otp = new OTPInput({
 *     length: 4,
 *     onComplete: (code) => verifyOtp(code),
 *   });
 */
export class OTPInput extends Component {
  static styles = '/components/base/Forms.css';
  constructor(props = {}) {
    super({
      length: 4,          // 4 | 6
      onComplete: null,   // (code: string) => void
      onChange: null,
      error: '',
      disabled: false,
      ...props,
    });

    this.state = { values: Array(props.length || 4).fill(''), error: props.error || '' };
  }

  render() {
    const { length, disabled } = this.props;
    const { values, error } = this.state;

    const inputs = Array.from({ length }, (_, i) => `
      <input
        type="text"
        inputmode="numeric"
        pattern="[0-9]"
        maxlength="1"
        class="afx-otp__input ${values[i] ? 'afx-otp__input--filled' : ''}"
        data-otp-index="${i}"
        value="${values[i] || ''}"
        ${disabled ? 'disabled' : ''}
        aria-label="Digit ${i + 1} of ${length}"
        autocomplete="${i === 0 ? 'one-time-code' : 'off'}"
      />
    `).join('');

    return `
      <div class="afx-otp ${error ? 'afx-otp--error' : ''}">
        <div class="afx-otp__inputs">${inputs}</div>
        ${error ? `<p class="afx-otp__error" role="alert">${Component.escape(error)}</p>` : ''}
      </div>
    `;
  }

  afterMount() {
    this.delegate('.afx-otp__input', 'keydown', (e, input) => {
      const idx = parseInt(input.dataset.otpIndex, 10);

      if (e.key === 'Backspace') {
        e.preventDefault();
        if (input.value) {
          this._setValue(idx, '');
        } else if (idx > 0) {
          this._focus(idx - 1);
          this._setValue(idx - 1, '');
        }
        return;
      }

      if (e.key === 'ArrowLeft' && idx > 0) { e.preventDefault(); this._focus(idx - 1); return; }
      if (e.key === 'ArrowRight' && idx < this.props.length - 1) { e.preventDefault(); this._focus(idx + 1); return; }
    });

    this.delegate('.afx-otp__input', 'input', (e, input) => {
      const idx = parseInt(input.dataset.otpIndex, 10);
      const raw = input.value.replace(/\D/g, '');

      if (!raw) return;

      // Handle paste (multiple chars)
      if (raw.length > 1) {
        const chars = raw.slice(0, this.props.length - idx).split('');
        chars.forEach((ch, i) => this._setValue(idx + i, ch, false));
        this._notify();
        const nextIdx = Math.min(idx + chars.length, this.props.length - 1);
        this._focus(nextIdx);
        return;
      }

      this._setValue(idx, raw, false);
      this._notify();
      if (idx < this.props.length - 1) this._focus(idx + 1);
    });

    this.delegate('.afx-otp__input', 'focus', (e, input) => {
      input.select();
    });

    // Auto-focus first input on mount
    requestAnimationFrame(() => this._focus(0));
  }

  _setValue(idx, value, rerender = true) {
    const values = [...this.state.values];
    values[idx] = value;
    this.state.values = values;
    if (rerender) {
      const input = this.$$('.afx-otp__input')[idx];
      if (input) {
        input.value = value;
        input.classList.toggle('afx-otp__input--filled', !!value);
      }
    }
  }

  _focus(idx) {
    const inputs = this.$$('.afx-otp__input');
    inputs[idx]?.focus();
  }

  _notify() {
    const code = this.state.values.join('');
    this.props.onChange?.(code);
    if (code.length === this.props.length && !code.includes('')) {
      this.props.onComplete?.(code);
    }
  }

  /** Returns current OTP string */
  getValue() { return this.state.values.join(''); }

  /** Clears all inputs */
  clear() {
    this.setState({ values: Array(this.props.length).fill(''), error: '' });
    requestAnimationFrame(() => this._focus(0));
  }

  /** Shows an error */
  setError(msg) {
    this.setState({ error: msg });
    requestAnimationFrame(() => this._focus(0));
  }

  /** Clears error */
  clearError() { this.setState({ error: '' }); }
}

// ─── Dropdown / Select ────────────────────────────────────────────────────

/**
 * Single-select dropdown with optional search.
 *
 * Usage:
 *   const dropdown = new Dropdown({
 *     label: 'Select LGA',
 *     options: [{ value: '1', label: 'Ikeja' }, ...],
 *     searchable: true,
 *     onChange: (option) => setLGA(option),
 *   });
 */
export class Dropdown extends Component {
  static styles = '/components/base/Forms.css';
  constructor(props = {}) {
    super({
      label: '',
      placeholder: 'Select an option',
      options: [],        // [{ value, label, disabled? }]
      value: null,        // currently selected value
      searchable: false,
      disabled: false,
      error: '',
      onChange: null,
      ...props,
    });

    this.state = {
      isOpen: false,
      search: '',
      value: props.value ?? null,
    };
  }

  render() {
    const { label, placeholder, options, searchable, disabled, error } = this.props;
    const { isOpen, search, value } = this.state;

    const selected = options.find((o) => o.value === value);
    const filtered = searchable && search
      ? options.filter((o) => o.label.toLowerCase().includes(search.toLowerCase()))
      : options;

    const id = `afx-dropdown-${this._id}`;

    return `
      <div class="afx-dropdown ${isOpen ? 'afx-dropdown--open' : ''} ${disabled ? 'afx-dropdown--disabled' : ''} ${error ? 'afx-dropdown--error' : ''}">
        ${label ? `<label class="afx-dropdown__label" for="${id}">${Component.escape(label)}</label>` : ''}

        <button
          type="button"
          class="afx-dropdown__trigger"
          id="${id}"
          aria-haspopup="listbox"
          aria-expanded="${isOpen}"
          ${disabled ? 'disabled' : ''}
        >
          <span class="afx-dropdown__value ${!selected ? 'afx-dropdown__value--placeholder' : ''}">
            ${selected ? Component.escape(selected.label) : Component.escape(placeholder)}
          </span>
          <span class="afx-dropdown__arrow" aria-hidden="true">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
              <polyline points="6 9 12 15 18 9"/>
            </svg>
          </span>
        </button>

        ${isOpen ? `
          <div class="afx-dropdown__menu" role="listbox" aria-label="${Component.escape(label || placeholder)}">
            ${searchable ? `
              <div class="afx-dropdown__search-wrap">
                <input
                  type="text"
                  class="afx-dropdown__search"
                  placeholder="Search..."
                  value="${Component.escape(search)}"
                  aria-label="Search options"
                  autocomplete="off"
                />
              </div>
            ` : ''}
            <div class="afx-dropdown__options">
              ${filtered.length === 0
          ? `<div class="afx-dropdown__empty">No options found</div>`
          : filtered.map((opt) => `
                    <div
                      class="afx-dropdown__option ${opt.value === value ? 'afx-dropdown__option--selected' : ''} ${opt.disabled ? 'afx-dropdown__option--disabled' : ''}"
                      role="option"
                      aria-selected="${opt.value === value}"
                      data-option-value="${Component.escape(String(opt.value))}"
                    >
                      ${Component.escape(opt.label)}
                      ${opt.value === value ? `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>` : ''}
                    </div>
                  `).join('')
        }
            </div>
          </div>
        ` : ''}

        ${error ? `<span class="afx-dropdown__error" role="alert">${Component.escape(error)}</span>` : ''}
      </div>
    `;
  }

  afterMount() {
    // Toggle open
    this.delegate('.afx-dropdown__trigger', 'click', () => {
      this.setState({ isOpen: !this.state.isOpen, search: '' });
      if (this.state.isOpen) {
        requestAnimationFrame(() => this.$('.afx-dropdown__search')?.focus());
        this._bindOutsideClick();
      }
    });

    // Select option
    this.delegate('[data-option-value]', 'click', (e, opt) => {
      const val = opt.dataset.optionValue;
      const option = this.props.options.find((o) => String(o.value) === val);
      if (!option || option.disabled) return;
      this.setState({ value: option.value, isOpen: false, search: '' });
      this.props.onChange?.(option);
    });

    // Search
    this.delegate('.afx-dropdown__search', 'input', (e, input) => {
      this.state.search = input.value;
      // Re-render only the options list
      const optionsEl = this.$('.afx-dropdown__options');
      if (optionsEl) {
        const filtered = this.props.options.filter((o) =>
          o.label.toLowerCase().includes(input.value.toLowerCase())
        );
        optionsEl.innerHTML = filtered.length === 0
          ? `<div class="afx-dropdown__empty">No options found</div>`
          : filtered.map((opt) => `
              <div class="afx-dropdown__option ${opt.value === this.state.value ? 'afx-dropdown__option--selected' : ''}"
                   data-option-value="${Component.escape(String(opt.value))}">
                ${Component.escape(opt.label)}
              </div>
            `).join('');
      }
    });

    // ESC to close
    this.on(document, 'keydown', (e) => {
      if (e.key === 'Escape' && this.state.isOpen) {
        this.setState({ isOpen: false });
      }
    });
  }

  _bindOutsideClick() {
    const handler = (e) => {
      if (!this.el?.contains(e.target)) {
        this.setState({ isOpen: false });
        document.removeEventListener('click', handler);
      }
    };
    setTimeout(() => document.addEventListener('click', handler), 0);
  }

  getValue() { return this.state.value; }
  setValue(value) { this.setState({ value }); }
  setError(msg) { this.props.error = msg; this._rerender(); }
  clearError() { this.props.error = ''; this._rerender(); }
}

// ─── File Upload ──────────────────────────────────────────────────────────

export class FileUpload extends Component {
  static styles = '/components/base/Forms.css';
  constructor(props = {}) {
    super({
      label: 'Upload File',
      accept: '*/*',
      maxSizeMB: 10,
      multiple: false,
      preview: true,       // Show image preview
      onChange: null,      // (files: File[]) => void
      error: '',
      ...props,
    });

    this.state = { files: [], dragOver: false, error: '' };
    this._inputId = `afx-file-${this._id}`;
  }

  render() {
    const { label, accept, multiple } = this.props;
    const { files, dragOver, error } = this.state;

    const previewHtml = files.length > 0
      ? files.map((f) => `
          <div class="afx-file__preview-item">
            ${f.type.startsWith('image/') && f.dataUrl
          ? `<img src="${f.dataUrl}" alt="${Component.escape(f.name)}" class="afx-file__preview-img" />`
          : `<div class="afx-file__preview-icon">
                   <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M13 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V9z"/><polyline points="13 2 13 9 20 9"/></svg>
                 </div>`
        }
            <div class="afx-file__preview-info">
              <p class="afx-file__preview-name">${Component.escape(f.name)}</p>
              <p class="afx-file__preview-size">${(f.size / 1024 / 1024).toFixed(2)} MB</p>
            </div>
            <button class="afx-file__preview-remove" data-file-name="${Component.escape(f.name)}" aria-label="Remove ${Component.escape(f.name)}">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
            </button>
          </div>
        `).join('')
      : '';

    return `
      <div class="afx-file-upload">
        ${label ? `<p class="afx-file__label">${Component.escape(label)}</p>` : ''}

        <div class="afx-file__zone ${dragOver ? 'afx-file__zone--drag' : ''} ${files.length > 0 ? 'afx-file__zone--has-files' : ''}">
          <input
            type="file"
            id="${this._inputId}"
            class="afx-file__input"
            accept="${accept}"
            ${multiple ? 'multiple' : ''}
            aria-label="${Component.escape(label)}"
          />
          <label class="afx-file__zone-content" for="${this._inputId}">
            <div class="afx-file__zone-icon" aria-hidden="true">
              <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
                <polyline points="16 16 12 12 8 16"/><line x1="12" y1="12" x2="12" y2="21"/>
                <path d="M20.39 18.39A5 5 0 0018 9h-1.26A8 8 0 103 16.3"/>
              </svg>
            </div>
            <p class="afx-file__zone-text">
              <span class="afx-file__zone-cta">Click to upload</span> or drag and drop
            </p>
            <p class="afx-file__zone-hint">Max ${this.props.maxSizeMB}MB${accept !== '*/*' ? ` · ${accept}` : ''}</p>
          </label>
        </div>

        ${previewHtml ? `<div class="afx-file__previews">${previewHtml}</div>` : ''}
        ${error ? `<p class="afx-file__error" role="alert">${Component.escape(error)}</p>` : ''}
      </div>
    `;
  }

  afterMount() {
    const input = this.$('.afx-file__input');
    const zone = this.$('.afx-file__zone');

    this.on(input, 'change', (e) => this._handleFiles(Array.from(e.target.files)));

    // Drag and drop
    this.on(zone, 'dragover', (e) => { e.preventDefault(); this.setState({ dragOver: true }); });
    this.on(zone, 'dragleave', () => this.setState({ dragOver: false }));
    this.on(zone, 'drop', (e) => {
      e.preventDefault();
      this.setState({ dragOver: false });
      this._handleFiles(Array.from(e.dataTransfer.files));
    });

    // Remove file
    this.delegate('[data-file-name]', 'click', (e, btn) => {
      e.preventDefault();
      const name = btn.dataset.fileName;
      const files = this.state.files.filter((f) => f.name !== name);
      this.setState({ files });
      this.props.onChange?.(files);
    });
  }

  _handleFiles(rawFiles) {
    const maxBytes = this.props.maxSizeMB * 1024 * 1024;
    const valid = [];
    let error = '';

    for (const f of rawFiles) {
      if (f.size > maxBytes) {
        error = `"${f.name}" exceeds the ${this.props.maxSizeMB}MB size limit.`;
        continue;
      }
      valid.push(f);
    }

    if (error) { this.setState({ error }); return; }

    // Generate data URLs for image previews
    const enriched = valid.map((f) => Object.assign(f, { dataUrl: null }));
    const readers = enriched.map((f) => {
      if (!f.type.startsWith('image/')) return Promise.resolve(f);
      return new Promise((res) => {
        const reader = new FileReader();
        reader.onload = (e) => { f.dataUrl = e.target.result; res(f); };
        reader.readAsDataURL(f);
      });
    });

    Promise.all(readers).then((files) => {
      const all = this.props.multiple ? [...this.state.files, ...files] : files;
      this.setState({ files: all, error: '' });
      this.props.onChange?.(all);
    });
  }

  getFiles() { return this.state.files; }
  clear() { this.setState({ files: [], error: '' }); }
}

// ─── Progress Bar ─────────────────────────────────────────────────────────

export class ProgressBar extends Component {
  static styles = '/components/base/Forms.css';
  constructor(props = {}) {
    super({
      value: 0,          // 0–100
      max: 100,
      label: '',
      showPercent: true,
      color: 'primary',  // primary | success | warning | error | info
      size: 'md',        // sm | md | lg
      animated: false,
      ...props,
    });
  }

  render() {
    return ProgressBar.html(this.props);
  }

  static html({ value = 0, max = 100, label = '', showPercent = true, color = 'primary', size = 'md', animated = false } = {}) {
    const pct = Math.min(Math.round((value / max) * 100), 100);
    return `
      <div class="afx-progress afx-progress--${size}">
        ${label || showPercent ? `
          <div class="afx-progress__header">
            ${label ? `<span class="afx-progress__label">${Component.escape(label)}</span>` : ''}
            ${showPercent ? `<span class="afx-progress__pct">${pct}%</span>` : ''}
          </div>
        ` : ''}
        <div class="afx-progress__track" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100">
          <div
            class="afx-progress__fill afx-progress__fill--${color} ${animated ? 'afx-progress__fill--animated' : ''}"
            style="width: ${pct}%"
          ></div>
        </div>
      </div>
    `;
  }

  setValue(value) {
    this.props.value = value;
    const fill = this.$('.afx-progress__fill');
    const pct = Math.min(Math.round((value / this.props.max) * 100), 100);
    if (fill) fill.style.width = `${pct}%`;
    const pctEl = this.$('.afx-progress__pct');
    if (pctEl) pctEl.textContent = `${pct}%`;
  }
}

// ─── Chat Bubble ──────────────────────────────────────────────────────────

export class ChatBubble extends Component {
  static styles = '/components/base/Forms.css';
  constructor(props = {}) {
    super({
      message: '',
      senderName: '',
      senderRole: 'citizen',  // citizen | admin
      variant: 'received',    // sent | received
      timestamp: null,
      ...props,
    });
  }

  render() {
    return ChatBubble.html(this.props);
  }

  static html({ message, senderName, senderRole, variant, timestamp } = {}) {
    const time = timestamp
      ? new Date(timestamp).toLocaleTimeString('en-NG', { hour: 'numeric', minute: '2-digit', hour12: true })
      : '';

    const isAdmin = senderRole === 'admin';

    return `
      <div class="afx-chat-bubble afx-chat-bubble--${variant}">
        <div class="afx-chat-bubble__content">
          ${variant === 'received' && senderName ? `
            <p class="afx-chat-bubble__sender ${isAdmin ? 'afx-chat-bubble__sender--admin' : ''}">
              ${Component.escape(senderName)}
              ${isAdmin ? `<span class="afx-chat-bubble__admin-tag">Official</span>` : ''}
            </p>
          ` : ''}
          <p class="afx-chat-bubble__text">${Component.escape(message)}</p>
          ${time ? `<span class="afx-chat-bubble__time">${time}</span>` : ''}
        </div>
      </div>
    `;
  }
}