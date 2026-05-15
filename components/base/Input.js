/**
 * AFX Connect — Input Component
 * ============================================================
 * Types: text | password | phone | search | textarea | email | number
 *
 * Usage:
 *   const input = new Input({
 *     type: 'phone',
 *     label: 'Phone Number',
 *     placeholder: '0801 234 5678',
 *     onChange: (value) => console.log(value),
 *   });
 *
 *   // Get current value
 *   input.getValue();
 *
 *   // Set error
 *   input.setError('Invalid phone number');
 *
 *   // Clear error
 *   input.clearError();
 */

import { Component } from '../../core/component.js';

// SVG icons (inline, no external deps)
const EYE_OPEN = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>`;
const EYE_CLOSED = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>`;
const SEARCH_ICON = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>`;
const CLEAR_ICON = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>`;

export class Input extends Component {
  static styles = '/components/base/Input.css';
  constructor(props = {}) {
    super({
      type: 'text',          // text | password | phone | search | email | number | textarea
      label: '',
      placeholder: '',
      value: '',
      name: '',
      id: '',
      disabled: false,
      readonly: false,
      required: false,
      error: '',
      hint: '',
      prefix: null,           // e.g. '+234' for phone
      suffix: null,           // e.g. unit label
      maxLength: null,
      rows: 4,                // textarea rows
      autocomplete: 'off',
      onChange: null,          // (value) => void
      onBlur: null,
      onFocus: null,
      onEnter: null,           // called when Enter is pressed
      ...props,
    });

    this.state = {
      value: props.value || '',
      showPassword: false,
      isFocused: false,
    };

    // Generate a stable ID for label association
    this._inputId = props.id || `afx-input-${this._id}`;
  }

  render() {
    const { type, label, placeholder, name, disabled, readonly,
      required, error, hint, prefix, suffix, maxLength,
      rows, autocomplete } = this.props;
    const { value, showPassword, isFocused } = this.state;

    const isPassword = type === 'password';
    const isSearch = type === 'search';
    const isPhone = type === 'phone';
    const isTextarea = type === 'textarea';

    const inputType = isPassword
      ? (showPassword ? 'text' : 'password')
      : isPhone ? 'tel'
        : isSearch ? 'search'
          : isTextarea ? null
            : type;

    const wrapperClasses = [
      'afx-input-wrapper',
      error ? 'afx-input-wrapper--error' : '',
      isFocused ? 'afx-input-wrapper--focused' : '',
      disabled ? 'afx-input-wrapper--disabled' : '',
    ].filter(Boolean).join(' ');

    const fieldClasses = [
      'afx-input-field',
      (prefix || isSearch) ? 'afx-input-field--has-prefix' : '',
      (suffix || isPassword || (isSearch && value)) ? 'afx-input-field--has-suffix' : '',
    ].filter(Boolean).join(' ');

    const labelHtml = label
      ? `<label class="afx-input-label" for="${this._inputId}">
           ${this.esc(label)}
           ${required ? '<span class="afx-input-required" aria-hidden="true">*</span>' : ''}
         </label>`
      : '';

    const prefixHtml = isSearch
      ? `<span class="afx-input-prefix afx-input-prefix--icon" aria-hidden="true">${SEARCH_ICON}</span>`
      : isPhone
        ? `<span class="afx-input-prefix">+234</span>`
        : prefix
          ? `<span class="afx-input-prefix">${this.esc(prefix)}</span>`
          : '';

    const suffixHtml = isPassword
      ? `<button type="button" class="afx-input-suffix afx-input-suffix--toggle" aria-label="${showPassword ? 'Hide password' : 'Show password'}" tabindex="-1">
           ${showPassword ? EYE_CLOSED : EYE_OPEN}
         </button>`
      : isSearch && value
        ? `<button type="button" class="afx-input-suffix afx-input-suffix--clear" aria-label="Clear search">${CLEAR_ICON}</button>`
        : suffix
          ? `<span class="afx-input-suffix afx-input-suffix--text">${this.esc(suffix)}</span>`
          : '';

    const commonAttrs = `
      id="${this._inputId}"
      name="${this.esc(name || this._inputId)}"
      ${disabled ? 'disabled' : ''}
      ${readonly ? 'readonly' : ''}
      ${required ? 'required' : ''}
      ${maxLength ? `maxlength="${maxLength}"` : ''}
      autocomplete="${autocomplete}"
      aria-invalid="${!!error}"
      aria-describedby="${error ? `${this._inputId}-error` : hint ? `${this._inputId}-hint` : ''}"
    `;

    const fieldHtml = isTextarea
      ? `<textarea
           class="${fieldClasses}"
           placeholder="${this.esc(placeholder)}"
           rows="${rows}"
           ${commonAttrs}
         >${this.esc(value)}</textarea>`
      : `<input
           class="${fieldClasses}"
           type="${inputType}"
           value="${this.esc(value)}"
           placeholder="${this.esc(placeholder)}"
           ${commonAttrs}
         />`;

    const errorHtml = error
      ? `<span class="afx-input-error" id="${this._inputId}-error" role="alert">${this.esc(error)}</span>`
      : '';

    const hintHtml = hint && !error
      ? `<span class="afx-input-hint" id="${this._inputId}-hint">${this.esc(hint)}</span>`
      : '';

    return `
      <div class="${wrapperClasses}">
        ${labelHtml}
        <div class="afx-input-control">
          ${prefixHtml}
          ${fieldHtml}
          ${suffixHtml}
        </div>
        ${errorHtml}
        ${hintHtml}
      </div>
    `;
  }

  afterMount() {
    const field = this.$('.afx-input-field');
    if (!field) return;

    // Input / change
    this.on(field, 'input', (e) => {
      const val = e.target.value;
      this.state.value = val;
      this.props.onChange?.(val);
      // Live-clear search suffix without full re-render
      const suffix = this.$('.afx-input-suffix--clear');
      if (suffix) {
        suffix.style.display = val ? '' : 'none';
      }
    });

    // Focus / blur
    this.on(field, 'focus', (e) => {
      this.state.isFocused = true;
      this.el.querySelector('.afx-input-control')?.classList.add('afx-input-control--focused');
      this.props.onFocus?.(e);
    });

    this.on(field, 'blur', (e) => {
      this.state.isFocused = false;
      this.el.querySelector('.afx-input-control')?.classList.remove('afx-input-control--focused');
      this.props.onBlur?.(e.target.value);
    });

    // Enter key
    if (this.props.onEnter) {
      this.on(field, 'keydown', (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
          e.preventDefault();
          this.props.onEnter(this.state.value);
        }
      });
    }

    // Password toggle
    const toggle = this.$('.afx-input-suffix--toggle');
    if (toggle) {
      this.on(toggle, 'click', () => {
        this.setState({ showPassword: !this.state.showPassword });
      });
    }

    // Search clear
    const clear = this.$('.afx-input-suffix--clear');
    if (clear) {
      this.on(clear, 'click', () => {
        this.setState({ value: '' });
        this.props.onChange?.('');
        this.$('.afx-input-field')?.focus();
      });
    }
  }

  /** Returns the current input value */
  getValue() {
    return this.state.value;
  }

  /** Sets the input value programmatically */
  setValue(value) {
    this.setState({ value });
  }

  /** Shows a validation error */
  setError(message) {
    this.props.error = message;
    this._rerender();
  }

  /** Clears the validation error */
  clearError() {
    this.props.error = '';
    this._rerender();
  }

  /** Focuses the underlying input element */
  focus() {
    this.$('.afx-input-field')?.focus();
  }
}