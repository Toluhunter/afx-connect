/**
 * AFX Connect — Sidebar Component
 * ============================================================
 * Shared base sidebar used by both web app and admin dashboard.
 * Subclasses provide their own nav items via getNavItems().
 *
 * Features:
 *   - Collapsible (icon-only mode)
 *   - Active route highlighting (subscribes to store.currentRoute)
 *   - Mobile drawer with overlay
 *   - Collapse state persisted to store.sidebarCollapsed
 *
 * Extend this:
 *   class WebSidebar extends Sidebar {
 *     getLogo() { return `<img src="/assets/logo.svg" alt="AFX Connect" />`; }
 *     getNavItems() { return [...]; }
 *   }
 */

import { Component } from '../../core/component.js';
import { store } from '../../core/store.js';
import { router } from '../../core/router.js';

// ── Icons ──────────────────────────────────────────────────────────────────
const CHEVRON_LEFT  = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"/></svg>`;
const CHEVRON_RIGHT = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>`;

export class Sidebar extends Component {
  static styles = '/components/layout/Sidebar.css';
  constructor(props = {}) {
    super(props);
    this.state = {
      collapsed: store.sidebarCollapsed || false,
      currentRoute: store.currentRoute || '/',
    };
  }

  /**
   * Override in subclasses to provide navigation items.
   * @returns {Array<{
   *   path: string,
   *   label: string,
   *   icon: string,        // SVG string
   *   exact?: boolean,     // Exact path match only
   *   badge?: number|null  // Optional notification badge
   * }>}
   */
  getNavItems() { return []; }

  /**
   * Override in subclasses to provide the logo/brand HTML.
   * @returns {string}
   */
  getLogo() {
    return `<span class="afx-sidebar__brand-text">AFX Connect</span>`;
  }

  /**
   * Override to provide footer content (e.g. logout button).
   * @returns {string}
   */
  getFooterContent() { return ''; }

  render() {
    const { collapsed, currentRoute } = this.state;
    const navItems = this.getNavItems();

    return `
      <aside class="afx-sidebar ${collapsed ? 'afx-sidebar--collapsed' : ''}" aria-label="Main navigation">

        <!-- Brand -->
        <div class="afx-sidebar__brand">
          <div class="afx-sidebar__logo">${this.getLogo()}</div>
          <button
            class="afx-sidebar__collapse-btn"
            aria-label="${collapsed ? 'Expand sidebar' : 'Collapse sidebar'}"
            aria-expanded="${!collapsed}"
            data-collapse
          >
            ${collapsed ? CHEVRON_RIGHT : CHEVRON_LEFT}
          </button>
        </div>

        <!-- Nav -->
        <nav class="afx-sidebar__nav" role="navigation">
          <ul class="afx-sidebar__nav-list" role="list">
            ${navItems.map((item) => this._renderNavItem(item, currentRoute)).join('')}
          </ul>
        </nav>

        <!-- Footer -->
        <div class="afx-sidebar__footer">
          ${this.getFooterContent()}
        </div>

      </aside>
    `;
  }

  _renderNavItem(item, currentRoute) {
    const isActive = item.exact
      ? currentRoute === item.path
      : currentRoute === item.path || currentRoute.startsWith(item.path + '/');

    const badgeHtml = item.badge
      ? `<span class="afx-sidebar__badge" aria-label="${item.badge} notifications">${item.badge > 99 ? '99+' : item.badge}</span>`
      : '';

    const tooltip = this.state.collapsed
      ? `title="${this.esc(item.label)}"`
      : '';

    return `
      <li class="afx-sidebar__nav-item" role="none">
        <a
          href="${item.path}"
          class="afx-sidebar__nav-link ${isActive ? 'afx-sidebar__nav-link--active' : ''}"
          role="menuitem"
          aria-current="${isActive ? 'page' : 'false'}"
          ${tooltip}
        >
          <span class="afx-sidebar__nav-icon" aria-hidden="true">${item.icon}</span>
          <span class="afx-sidebar__nav-label">${this.esc(item.label)}</span>
          ${badgeHtml}
        </a>
      </li>
    `;
  }

  afterMount() {
    // Collapse toggle
    this.delegate('[data-collapse]', 'click', () => {
      const collapsed = !this.state.collapsed;
      this.setState({ collapsed });
      store.sidebarCollapsed = collapsed;
    });

    // Subscribe to route changes so active item updates
    this.subscribe(store, 'currentRoute', (route) => {
      this.setState({ currentRoute: route });
    });

    // Subscribe to unread notifications for badge
    this.subscribe(store, 'unreadNotificationCount', () => {
      this._rerender();
    });
  }

  /** Open sidebar on mobile (called by Topbar hamburger) */
  openMobile() {
    this.el?.classList.add('afx-sidebar--mobile-open');
    document.body.classList.add('afx-sidebar-overlay-visible');
  }

  /** Close sidebar on mobile */
  closeMobile() {
    this.el?.classList.remove('afx-sidebar--mobile-open');
    document.body.classList.remove('afx-sidebar-overlay-visible');
  }
}

// ─── Web App Sidebar ──────────────────────────────────────────────────────

const HOME_ICON = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>`;
const TRENDING_ICON = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/></svg>`;
const REELS_ICON = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="23 7 16 12 23 17 23 7"/><rect x="1" y="5" width="15" height="14" rx="2" ry="2"/></svg>`;
const CHAT_ICON = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"/></svg>`;
const BELL_ICON = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 01-3.46 0"/></svg>`;
const SETTINGS_ICON = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83-2.83l.06-.06A1.65 1.65 0 004.68 15a1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 012.83-2.83l.06.06A1.65 1.65 0 009 4.68a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 2.83l-.06.06A1.65 1.65 0 0019.4 9a1.65 1.65 0 001.51 1H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z"/></svg>`;
const USER_ICON = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>`;
const LOGOUT_ICON = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>`;

export class WebSidebar extends Sidebar {
  getLogo() {
    return `
      <div class="afx-sidebar__logo-wrap">
        <div class="afx-sidebar__logo-icon" aria-hidden="true">
          <svg width="28" height="28" viewBox="0 0 32 32" fill="none">
            <rect width="32" height="32" rx="8" fill="#068927"/>
            <path d="M8 20l6-8 4 5 3-4 5 7" stroke="white" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
        </div>
        <span class="afx-sidebar__brand-text">AFX Connect</span>
      </div>
    `;
  }

  getNavItems() {
    const unread = store.unreadNotificationCount || 0;
    return [
      { path: '/home',          label: 'Home',          icon: HOME_ICON,     exact: true },
      { path: '/trending',      label: 'Trending',      icon: TRENDING_ICON },
      { path: '/reels',         label: 'Reels',         icon: REELS_ICON },
      { path: '/chat',          label: 'Community Chat',icon: CHAT_ICON },
      { path: '/notifications', label: 'Notifications', icon: BELL_ICON, badge: unread || null },
      { path: '/settings',      label: 'Settings',      icon: SETTINGS_ICON },
      { path: '/profile',       label: 'My Profile',    icon: USER_ICON },
    ];
  }

  getFooterContent() {
    const user = store.currentUser;
    if (!user) return '';
    return `
      <div class="afx-sidebar__user">
        <div class="afx-sidebar__user-avatar">
          ${user.name.split(' ').slice(0,2).map(n => n[0]?.toUpperCase()).join('')}
        </div>
        <div class="afx-sidebar__user-info">
          <p class="afx-sidebar__user-name">${this.esc(user.name)}</p>
          <p class="afx-sidebar__user-lga">${this.esc(user.lgaName || '')}</p>
        </div>
        <button class="afx-sidebar__logout" data-logout aria-label="Log out">${LOGOUT_ICON}</button>
      </div>
    `;
  }

  afterMount() {
    super.afterMount();
    this.delegate('[data-logout]', 'click', async () => {
      const { clearSession } = await import('../../utils/storage.js');
      const { showToast } = await import('../../core/store.js');
      clearSession();
      store.reset();
      router.replace('/login');
    });
  }
}

// ─── Admin Sidebar ────────────────────────────────────────────────────────

const DASHBOARD_ICON = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></svg>`;
const USERS_ICON = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 00-3-3.87"/><path d="M16 3.13a4 4 0 010 7.75"/></svg>`;
const NEWS_ICON = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 22h16a2 2 0 002-2V4a2 2 0 00-2-2H8a2 2 0 00-2 2v16a2 2 0 01-2 2zm0 0a2 2 0 01-2-2v-9c0-1.1.9-2 2-2h2"/><path d="M18 14h-8"/><path d="M15 18h-5"/><path d="M10 6h8v4h-8V6z"/></svg>`;
const ADVERT_ICON = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></svg>`;
const ANALYTICS_ICON = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>`;
const TRAFFIC_ICON = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 00-3-3.87"/><path d="M16 3.13a4 4 0 010 7.75"/></svg>`;

export class AdminSidebar extends Sidebar {
  getLogo() {
    return `
      <div class="afx-sidebar__logo-wrap">
        <div class="afx-sidebar__logo-icon" aria-hidden="true">
          <svg width="28" height="28" viewBox="0 0 32 32" fill="none">
            <rect width="32" height="32" rx="8" fill="#068927"/>
            <path d="M8 20l6-8 4 5 3-4 5 7" stroke="white" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
        </div>
        <div class="afx-sidebar__brand-stack">
          <span class="afx-sidebar__brand-text">AFX Connect</span>
          <span class="afx-sidebar__brand-sub">Admin Portal</span>
        </div>
      </div>
    `;
  }

  getNavItems() {
    return [
      { path: '/admin',          label: 'Dashboard',    icon: DASHBOARD_ICON, exact: true },
      { path: '/admin/users',    label: 'Users',         icon: USERS_ICON },
      { path: '/admin/news',     label: 'News Headlines',icon: NEWS_ICON },
      { path: '/admin/reels',    label: 'Reels',         icon: REELS_ICON },
      { path: '/admin/trending', label: 'Trending News', icon: TRENDING_ICON },
      { path: '/admin/chat',     label: 'Chat & Support',icon: CHAT_ICON },
      { path: '/admin/adverts',  label: 'Adverts',       icon: ADVERT_ICON },
      { path: '/admin/analytics',label: 'Analytics',     icon: ANALYTICS_ICON },
      { path: '/admin/traffic',  label: 'Site Traffic',  icon: TRAFFIC_ICON },
      { path: '/admin/settings', label: 'Settings',      icon: SETTINGS_ICON },
    ];
  }

  getFooterContent() {
    const admin = store.currentAdmin;
    if (!admin) return '';
    return `
      <div class="afx-sidebar__user">
        <div class="afx-sidebar__user-avatar afx-sidebar__user-avatar--admin">
          ${admin.name.split(' ').slice(0,2).map(n => n[0]?.toUpperCase()).join('')}
        </div>
        <div class="afx-sidebar__user-info">
          <p class="afx-sidebar__user-name">${this.esc(admin.name)}</p>
          <p class="afx-sidebar__user-lga">${this.esc(admin.role?.replace('_', ' ') || '')}</p>
        </div>
        <button class="afx-sidebar__logout" data-logout aria-label="Log out">${LOGOUT_ICON}</button>
      </div>
    `;
  }

  afterMount() {
    super.afterMount();
    this.delegate('[data-logout]', 'click', async () => {
      const { clearSession } = await import('../../utils/storage.js');
      clearSession();
      store.reset();
      router.replace('/admin/login');
    });
  }
}
