/**
 * AFX Connect — 404 Not Found (Web App)
 * Route: /404
 */
import { Component } from '../../core/component.js';
import { router } from '../../core/router.js';
import { store } from '../../core/store.js';

export default class NotFoundPage extends Component {
  render() {
    const isLoggedIn = store.isAuthenticated && store.role === 'citizen';
    return `
      <div class="notfound-shell">
        <div class="notfound-card">
          <div class="notfound-code" aria-hidden="true">404</div>
          <h1 class="notfound-title">Page not found</h1>
          <p class="notfound-desc">
            The page you're looking for doesn't exist or may have been moved.
          </p>
          <a
            href="${isLoggedIn ? '/home' : '/'}"
            class="afx-btn afx-btn--primary afx-btn--md"
          >
            ${isLoggedIn ? '← Back to home' : '← Back to start'}
          </a>
        </div>
      </div>
    `;
  }
}
