/**
 * AFX Connect — Badge Component
 * ============================================================
 * Variants map to semantic colours defined in tokens.css.
 *
 * Preset variants:
 *   active | suspended | pending | draft | published
 *   official | community | security | event
 *   proposal | info | warning | error
 *
 * Usage:
 *   // As a Component instance
 *   new Badge({ label: 'Active', variant: 'active' }).mount(container);
 *
 *   // As a static HTML string (for use inside other render() calls)
 *   Badge.html('Active', 'active')
 *   Badge.html('Official', 'official', 'sm')
 */

import { Component } from '../../core/component.js';

export class Badge extends Component {
  static styles = '/components/base/Badge.css';
  constructor(props = {}) {
    super({
      label: '',
      variant: 'active',  // see variants above
      size: 'md',         // sm | md
      dot: false,         // show a coloured dot before label
      ...props,
    });
  }

  render() {
    return Badge.html(this.props.label, this.props.variant, this.props.size, this.props.dot);
  }

  /**
   * Returns the badge HTML string — use inside other components' render().
   * @param {string} label
   * @param {string} variant
   * @param {'sm'|'md'} size
   * @param {boolean} dot
   * @returns {string}
   */
  static html(label, variant = 'active', size = 'md', dot = false) {
    const dotHtml = dot ? `<span class="afx-badge__dot"></span>` : '';
    return `
      <span class="afx-badge afx-badge--${variant} afx-badge--${size}">
        ${dotHtml}${label}
      </span>
    `;
  }

  /**
   * Maps a raw status string from the API to the correct variant name.
   * @param {string} status
   * @returns {string}
   */
  static variantFor(status) {
    const map = {
      active: 'active',
      suspended: 'suspended',
      pending: 'pending',
      draft: 'draft',
      published: 'active',
      paused: 'pending',
      open: 'info',
      resolved: 'active',
      flagged: 'error',
      'Security Alert': 'security',
      'Official': 'official',
      'Community': 'community',
      'Event': 'event',
      super_admin: 'official',
      admin: 'active',
      moderator: 'community',
    };
    return map[status] || 'draft';
  }
}