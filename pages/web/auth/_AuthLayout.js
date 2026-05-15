/**
 * AFX Connect — Auth Layout
 * ============================================================
 * Shared shell for all auth pages (signup, login, OTP, etc.)
 * Renders a centred card with the AFX logo, a title, subtitle,
 * and a content slot.
 *
 * Usage (inside a page's render()):
 *   return AuthLayout.wrap({
 *     title: 'Create your account',
 *     subtitle: 'Join your LGA community today.',
 *     content: `<form>...</form>`,
 *     footer: `Already have an account? <a href="/login">Log in</a>`,
 *   });
 */

export class AuthLayout {
  /**
   * @param {{ title: string, subtitle?: string, content: string, footer?: string, narrow?: boolean }} opts
   * @returns {string}
   */
  static wrap({ title, subtitle, content, footer, narrow = false }) {
    return `
      <div class="auth-shell">
        <div class="auth-card ${narrow ? 'auth-card--narrow' : ''}">

          <!-- Logo -->
          <div class="auth-card__logo" aria-hidden="true">
            <svg width="40" height="40" viewBox="0 0 32 32" fill="none">
              <rect width="32" height="32" rx="8" fill="#068927"/>
              <path d="M8 20l6-8 4 5 3-4 5 7" stroke="white" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
          </div>

          <!-- Heading -->
          <div class="auth-card__heading">
            <h1 class="auth-card__title">${title}</h1>
            ${subtitle ? `<p class="auth-card__subtitle">${subtitle}</p>` : ''}
          </div>

          <!-- Content slot -->
          <div class="auth-card__content">
            ${content}
          </div>

          <!-- Footer slot -->
          ${footer ? `<div class="auth-card__footer">${footer}</div>` : ''}

        </div>

        <!-- Background decoration -->
        <div class="auth-shell__bg" aria-hidden="true">
          <div class="auth-shell__bg-circle auth-shell__bg-circle--1"></div>
          <div class="auth-shell__bg-circle auth-shell__bg-circle--2"></div>
        </div>
      </div>
    `;
  }
}