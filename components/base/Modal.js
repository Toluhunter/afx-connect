/**
 * AFX Connect — Modal Component
 * ============================================================
 * Base modal with overlay, close button, keyboard trap, and
 * configurable header / body / footer slots.
 *
 * Sizes: sm (480px) | md (600px) | lg (800px) | xl (1000px) | full
 *
 * Usage:
 *   const modal = new Modal({
 *     title: 'Edit User',
 *     size: 'md',
 *     body: '<p>Content here</p>',
 *     footer: `
 *       <button class="afx-btn afx-btn--ghost afx-btn--md" data-modal-close>Cancel</button>
 *       <button class="afx-btn afx-btn--primary afx-btn--md">Save</button>
 *     `,
 *     onClose: () => console.log('closed'),
 *   });
 *   modal.mount(document.body, { append: true });
 *   modal.open();
 *
 *   // Close from outside
 *   modal.close();
 */

import { Component } from '../../core/component.js';

const CLOSE_ICON = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>`;

export class Modal extends Component {
  static styles = '/components/base/Modal.css';
  constructor(props = {}) {
    super({
      title: '',
      size: 'md',          // sm | md | lg | xl | full
      body: '',             // HTML string or rendered content
      footer: '',           // HTML string
      showClose: true,
      closeOnOverlay: true,
      closeOnEsc: true,
      onClose: null,
      onOpen: null,
      ...props,
    });

    this.state = { isOpen: false };
    this._focusTrap = null;
    this._previousFocus = null;
  }

  render() {
    const { title, size, body, footer, showClose } = this.props;
    const { isOpen } = this.state;

    return `
      <div
        class="afx-modal-overlay ${isOpen ? 'afx-modal-overlay--visible' : ''}"
        role="dialog"
        aria-modal="true"
        aria-label="${this.esc(title)}"
        tabindex="-1"
      >
        <div class="afx-modal afx-modal--${size}" role="document">

          ${title || showClose ? `
            <div class="afx-modal__header">
              ${title ? `<h2 class="afx-modal__title">${this.esc(title)}</h2>` : ''}
              ${showClose ? `
                <button class="afx-modal__close" aria-label="Close modal" data-modal-close>
                  ${CLOSE_ICON}
                </button>
              ` : ''}
            </div>
          ` : ''}

          <div class="afx-modal__body">
            ${body}
          </div>

          ${footer ? `
            <div class="afx-modal__footer">
              ${footer}
            </div>
          ` : ''}

        </div>
      </div>
    `;
  }

  afterMount() {
    // Close button
    this.delegate('[data-modal-close]', 'click', () => this.close());

    // Overlay click
    if (this.props.closeOnOverlay) {
      this.on(this.el, 'click', (e) => {
        if (e.target === this.el) this.close();
      });
    }

    // ESC key
    if (this.props.closeOnEsc) {
      this._escHandler = (e) => {
        if (e.key === 'Escape' && this.state.isOpen) this.close();
      };
      this.on(document, 'keydown', this._escHandler);
    }
  }

  /** Opens the modal */
  open() {
    this._previousFocus = document.activeElement;
    this.setState({ isOpen: true });
    document.body.style.overflow = 'hidden';
    this.el.classList.add('afx-modal-overlay--visible');
    // Focus the modal for accessibility
    requestAnimationFrame(() => {
      this.el?.focus();
      this._trapFocus();
    });
    this.props.onOpen?.();
  }

  /** Closes the modal */
  close() {
    this.setState({ isOpen: false });
    document.body.style.overflow = '';
    this.el.classList.remove('afx-modal-overlay--visible');
    this._releaseFocus();
    this.props.onClose?.();
  }

  /**
   * Updates the modal body content without a full re-render.
   * Useful for loading states.
   * @param {string} html
   */
  setBody(html) {
    const body = this.$('.afx-modal__body');
    if (body) body.innerHTML = html;
    else {
      this.props.body = html;
      this._rerender();
    }
  }

  /**
   * Updates the modal footer.
   * @param {string} html
   */
  setFooter(html) {
    const footer = this.$('.afx-modal__footer');
    if (footer) footer.innerHTML = html;
    else {
      this.props.footer = html;
      this._rerender();
    }
  }

  // ── Focus trap ──────────────────────────────────────────────────────

  _trapFocus() {
    const focusable = this.el.querySelectorAll(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    );
    if (!focusable.length) return;

    const first = focusable[0];
    const last = focusable[focusable.length - 1];

    this._focusTrap = (e) => {
      if (e.key !== 'Tab') return;
      if (e.shiftKey) {
        if (document.activeElement === first) {
          e.preventDefault();
          last.focus();
        }
      } else {
        if (document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    this.on(this.el, 'keydown', this._focusTrap);
    first.focus();
  }

  _releaseFocus() {
    this._previousFocus?.focus();
  }

  unmount() {
    document.body.style.overflow = '';
    super.unmount();
  }
}