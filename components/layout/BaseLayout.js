/**
 * AFX Connect — BaseLayout Component
 * ============================================================
 * The shell that wraps every authenticated page.
 * Composes a Sidebar + Topbar + main content area.
 *
 * Subclasses:
 *   WebLayout   — citizen app layout (WebSidebar + WebTopbar)
 *   AdminLayout — admin dashboard layout (AdminSidebar + AdminTopbar)
 *
 * Usage (in a page component):
 *   import { WebLayout } from '../../components/layout/BaseLayout.js';
 *
 *   export default class HomePage extends Component {
 *     mount(container) {
 *       this._layout = new WebLayout({ title: 'Home' });
 *       this._layout.mount(container);
 *       this._layout.setContent(this._renderContent());
 *       return this;
 *     }
 *   }
 *
 * Or extend directly for pages that need full control:
 *   export default class HomePage extends WebLayout {
 *     getContent() { return `<div>...</div>`; }
 *   }
 */

import { Component } from '../../core/component.js';
import { WebSidebar, AdminSidebar } from './Sidebar.js';
import { WebTopbar, AdminTopbar } from './Topbar.js';
import { ToastContainer } from '../base/UI.js';
import { store } from '../../core/store.js';
import { api } from '../../api/client.js';

export class BaseLayout extends Component {
  static styles = '/components/layout/BaseLayout.css';
  constructor(props = {}) {
    super({
      title: '',
      breadcrumbs: [],
      ...props,
    });

    this._sidebar = null;
    this._topbar  = null;
    this._toast   = null;
  }

  /**
   * Override in subclasses to return the Sidebar class to use.
   * @returns {typeof import('./Sidebar.js').Sidebar}
   */
  getSidebarClass() { throw new Error('getSidebarClass() must be implemented'); }

  /**
   * Override in subclasses to return the Topbar class to use.
   * @returns {typeof import('./Topbar.js').Topbar}
   */
  getTopbarClass() { throw new Error('getTopbarClass() must be implemented'); }

  /**
   * Override in subclasses to return initial page content HTML.
   * Called once on mount. Update content later via setContent().
   * @returns {string}
   */
  getContent() { return ''; }

  render() {
    return `
      <div class="afx-layout">
        <!-- Sidebar mount point -->
        <div class="afx-layout__sidebar" id="layout-sidebar"></div>

        <!-- Main area: topbar + scrollable content -->
        <div class="afx-layout__main" id="layout-main">
          <div class="afx-layout__topbar" id="layout-topbar"></div>
          <main
            class="afx-layout__content"
            id="layout-content"
            role="main"
            aria-label="${this.esc(this.props.title || 'Main content')}"
          >
            ${this.getContent()}
          </main>
        </div>
      </div>
    `;
  }

  afterMount() {
    // Mount sidebar
    const SidebarClass = this.getSidebarClass();
    this._sidebar = new SidebarClass();
    this.addChild(this._sidebar);
    this._sidebar.mount(document.getElementById('layout-sidebar'));

    // Mount topbar
    const TopbarClass = this.getTopbarClass();
    this._topbar = new TopbarClass({
      title: this.props.title,
      breadcrumbs: this.props.breadcrumbs,
      onMenuClick: () => {
        this._sidebar.openMobile();
        // Close sidebar when overlay is clicked
        const closeOverlay = (e) => {
          if (!document.querySelector('.afx-sidebar')?.contains(e.target)) {
            this._sidebar.closeMobile();
            document.removeEventListener('click', closeOverlay);
          }
        };
        setTimeout(() => document.addEventListener('click', closeOverlay), 10);
      },
    });
    this.addChild(this._topbar);
    this._topbar.mount(document.getElementById('layout-topbar'));

    // Mount toast container once
    if (!document.querySelector('.afx-toast-container')) {
      this._toast = new ToastContainer();
      this._toast.mount(document.body, { append: true });
    }

    // Subscribe to page loading state
    this.subscribe(store, 'isPageLoading', (loading) => {
      const overlay = this.$('#layout-loading');
      if (loading) {
        if (!overlay) {
          const el = document.createElement('div');
          el.id = 'layout-loading';
          el.className = 'page-loading-overlay';
          el.innerHTML = `<div class="page-loading-spinner" role="status" aria-label="Loading"></div>`;
          this.el?.appendChild(el);
        }
      } else {
        overlay?.remove();
      }
    });

    // Run any page-level init
    this.onContentReady();
  }

  /**
   * Called after the layout is fully mounted.
   * Override in page subclasses to fetch data, mount child components etc.
   */
  onContentReady() {}

  /**
   * Replaces the main content area's innerHTML.
   * @param {string} html
   */
  setContent(html) {
    const content = document.getElementById('layout-content');
    if (content) content.innerHTML = html;
  }

  /**
   * Returns the main content container element.
   * @returns {HTMLElement|null}
   */
  getContentEl() {
    return document.getElementById('layout-content');
  }

  /**
   * Updates the page title in the topbar.
   * @param {string} title
   */
  setTitle(title) {
    this.props.title = title;
    this._topbar?.update({ title });
    document.title = `${title} — AFX Connect`;
  }
}

// ─── Web App Layout ───────────────────────────────────────────────────────

export class WebLayout extends BaseLayout {
  getSidebarClass() { return WebSidebar; }
  getTopbarClass()  { return WebTopbar; }

  afterMount() {
    if (!store.isAuthenticated || store.role !== 'citizen') {
      import('../../core/router.js').then(({ router }) => router.replace('/login'));
      return;
    }
    super.afterMount();

    // Load LGA list if not already loaded
    if (!store.lgaList?.length) {
      api.lgas.getAll().then((res) => {
        if (res.data) store.lgaList = res.data;
      });
    }

    // Refresh unread notification count
    if (store.currentUser) {
      api.notifications.getUnreadCount().then((res) => {
        if (res.data) store.unreadNotificationCount = res.data.count;
      });
    }
  }


}

// ─── Admin Layout ─────────────────────────────────────────────────────────

/**
 * AdminLayout — shell for every admin dashboard page.
 *
 * Extends BaseLayout with:
 *   - AdminSidebar + AdminTopbar wired in
 *   - Breadcrumb support passed through to AdminTopbar
 *   - Role guard re-check on every mount (defense-in-depth)
 *   - Admin-specific page loading behaviour
 *   - setPageHeader() helper for consistent page headers
 *
 * Usage (extend in an admin page):
 *   export default class UsersPage extends AdminLayout {
 *     constructor(props) {
 *       super({
 *         title: 'User Management',
 *         breadcrumbs: [{ label: 'Dashboard', path: '/admin' }, { label: 'Users' }],
 *         ...props,
 *       });
 *     }
 *     getContent() { return `<div id="users-inner"></div>`; }
 *     onContentReady() { this._loadUsers(); }
 *   }
 */
export class AdminLayout extends BaseLayout {
  constructor(props = {}) {
    super({
      title: '',
      breadcrumbs: [],
      ...props,
    });
  }

  getSidebarClass() { return AdminSidebar; }
  getTopbarClass() { return AdminTopbar; }

  afterMount() {
    if (!store.isAuthenticated || store.role !== 'admin') {
      import('../../core/router.js').then(({ router }) => router.replace('/login'));
      return;
    }

    super.afterMount();
  }

  /**
   * Renders a standard admin page header into the content area.
   * Call from onContentReady() before populating the rest of the page.
   *
   * @param {Object} opts
   * @param {string} opts.title
   * @param {string} [opts.subtitle]
   * @param {string} [opts.actionsHtml] - HTML string for the actions slot
   * @returns {HTMLElement} The header element (already in the DOM)
   */
  renderPageHeader({ title, subtitle = '', actionsHtml = '' } = {}) {
    const content = this.getContentEl();
    if (!content) return null;

    const header = document.createElement('div');
    header.className = 'afx-page-header';
    header.innerHTML = `
      <div class="afx-page-header__text">
        <h1 class="afx-page-header__title">${this.esc(title)}</h1>
        ${subtitle ? `<p class="afx-page-header__subtitle">${this.esc(subtitle)}</p>` : ''}
      </div>
      ${actionsHtml ? `<div class="afx-page-header__actions" id="page-header-actions">${actionsHtml}</div>` : ''}
    `;

    // Prepend — header always sits at the top of the content area
    content.insertBefore(header, content.firstChild);
    return header;
  }

  /**
   * Mounts a Button into the page header actions slot.
   * Must be called after renderPageHeader().
   *
   * @param {import('../base/Button.js').Button} buttonInstance
   */
  mountHeaderAction(buttonInstance) {
    const slot = this.getContentEl()?.querySelector('#page-header-actions');
    if (!slot) return;
    this.addChild(buttonInstance);
    buttonInstance.mount(slot);
  }
}