/**
 * AFX Connect — Button Component
 * ============================================================
 * Variants: primary | secondary | ghost | danger | icon
 * Sizes:    sm | md | lg
 * States:   default | loading | disabled
 *
 * Usage:
 *   const btn = new Button({
 *     label: 'Save Changes',
 *     variant: 'primary',
 *     size: 'md',
 *     onClick: () => handleSave(),
 *   });
 *   btn.mount(container);
 *
 *   // Set loading
 *   btn.setLoading(true);
 *
 *   // Icon button
 *   new Button({ icon: '<svg>...</svg>', label: 'Delete', variant: 'icon' })
 */

import { Component } from '../../core/component.js';

export class Button extends Component {
  static styles = '/components/base/Button.css';
  constructor(props = {}) {
    super({
      label: '',
      variant: 'primary',   // primary | secondary | ghost | danger | icon
      size: 'md',            // sm | md | lg
      type: 'button',        // button | submit | reset
      disabled: false,
      loading: false,
      icon: null,            // SVG string — shown left of label
      iconOnly: false,       // true = no label, square button
      fullWidth: false,
      onClick: null,
      ...props,
    });

    this.state = { loading: props.loading || false };
  }

  render() {
    const { variant, size, type, disabled, icon, iconOnly, fullWidth, label } = this.props;
    const { loading } = this.state;

    const isDisabled = disabled || loading;

    const classes = [
      'afx-btn',
      `afx-btn--${variant}`,
      `afx-btn--${size}`,
      loading ? 'afx-btn--loading' : '',
      iconOnly ? 'afx-btn--icon-only' : '',
      fullWidth ? 'afx-btn--full' : '',
    ].filter(Boolean).join(' ');

    const iconHtml = icon
      ? `<span class="afx-btn__icon" aria-hidden="true">${icon}</span>`
      : '';

    const spinnerHtml = loading
      ? `<span class="afx-btn__spinner" aria-hidden="true"></span>`
      : '';

    const labelHtml = !iconOnly && label
      ? `<span class="afx-btn__label">${this.esc(label)}</span>`
      : '';

    return `
      <button
        class="${classes}"
        type="${type}"
        ${isDisabled ? 'disabled' : ''}
        aria-disabled="${isDisabled}"
        aria-label="${iconOnly ? this.esc(label) : ''}"
        aria-busy="${loading}"
      >
        ${spinnerHtml}
        ${iconHtml}
        ${labelHtml}
      </button>
    `;
  }

  afterMount() {
    if (this.props.onClick) {
      this.on(this.el, 'click', (e) => {
        if (this.state.loading || this.props.disabled) return;
        this.props.onClick(e);
      });
    }
  }

  /**
   * Programmatically set loading state.
   * @param {boolean} loading
   */
  setLoading(loading) {
    this.setState({ loading });
  }

  /**
   * Programmatically enable/disable.
   * @param {boolean} disabled
   */
  setDisabled(disabled) {
    this.props.disabled = disabled;
    this._rerender();
  }

  /**
   * Update the button label.
   * @param {string} label
   */
  setLabel(label) {
    this.props.label = label;
    this._rerender();
  }
}