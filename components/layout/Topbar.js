/**
 * AFX Connect — Topbar Component
 * ============================================================
 * Shared topbar used by both web app and admin layouts.
 * Displays: hamburger (mobile) | page title | LGA selector | notifications | avatar
 *
 * WebTopbar   — citizen-facing: LGA selector + bell + avatar
 * AdminTopbar — admin-facing: breadcrumb + avatar
 */

import { Component } from '../../core/component.js';
import { store } from '../../core/store.js';
import { router } from '../../core/router.js';
import { Avatar } from '../base/UI.js';

// ── Icons ──────────────────────────────────────────────────────────────────
const MENU_ICON = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="18" x2="21" y2="18"/></svg>`;
const BELL_ICON = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 01-3.46 0"/></svg>`;
const MAP_ICON = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z"/><circle cx="12" cy="10" r="3"/></svg>`;
const CHEVRON_DOWN = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>`;
const SEARCH_ICON_SM = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>`;

export class Topbar extends Component {
  static styles = '/components/layout/Topbar.css';
  constructor(props = {}) {
    super({
      title: '',
      onMenuClick: null,   // () => void — triggers sidebar mobile open
      ...props,
    });
  }

  render() {
    throw new Error('Use WebTopbar or AdminTopbar, not Topbar directly.');
  }
}

// ─── Web App Topbar ───────────────────────────────────────────────────────

export class WebTopbar extends Component {
  static styles = '/components/layout/Topbar.css';
  constructor(props = {}) {
    super({
      title: '',
      onMenuClick: null,
      ...props,
    });

    this.state = {
      unread: store.unreadNotificationCount || 0,
      lga: store.currentLGA,
      showLGADropdown: false,
      lgaSearch: '',
      lgaList: store.lgaList || [],
    };
  }

  render() {
    const { title, onMenuClick } = this.props;
    const { unread, lga, showLGADropdown, lgaSearch, lgaList } = this.state;

    const user = store.currentUser;
    const filteredLGAs = lgaSearch
      ? lgaList.filter((l) => l.name.toLowerCase().includes(lgaSearch.toLowerCase()))
      : lgaList;

    return `
      <header class="afx-topbar" role="banner">

        <!-- Left: Hamburger + Title -->
        <div class="afx-topbar__left">
          <button
            class="afx-topbar__menu-btn"
            aria-label="Open navigation"
            data-menu-btn
          >${MENU_ICON}</button>

          ${title ? `<h1 class="afx-topbar__title">${this.esc(title)}</h1>` : ''}
        </div>

        <!-- Right: LGA selector + Bell + Avatar -->
        <div class="afx-topbar__right">

          <!-- LGA Selector -->
          <div class="afx-topbar__lga-wrap ${showLGADropdown ? 'afx-topbar__lga-wrap--open' : ''}">
            <button
              class="afx-topbar__lga-btn"
              aria-label="Change LGA: ${this.esc(lga?.name || 'Select LGA')}"
              aria-haspopup="true"
              aria-expanded="${showLGADropdown}"
              data-lga-toggle
            >
              <span class="afx-topbar__lga-icon">${MAP_ICON}</span>
              <span class="afx-topbar__lga-name">${this.esc(lga?.name || 'Select LGA')}</span>
              <span class="afx-topbar__lga-chevron">${CHEVRON_DOWN}</span>
            </button>

            ${showLGADropdown ? `
              <div class="afx-topbar__lga-dropdown" role="dialog" aria-label="Select LGA">
                <div class="afx-topbar__lga-search">
                  <span class="afx-topbar__lga-search-icon" aria-hidden="true">${SEARCH_ICON_SM}</span>
                  <input
                    type="text"
                    class="afx-topbar__lga-search-input"
                    placeholder="Search LGAs..."
                    value="${this.esc(lgaSearch)}"
                    autocomplete="off"
                    aria-label="Search LGAs"
                  />
                </div>
                <ul class="afx-topbar__lga-list" role="listbox">
                  ${filteredLGAs.length === 0
                    ? `<li class="afx-topbar__lga-empty">No LGAs found</li>`
                    : filteredLGAs.map((l) => `
                        <li
                          class="afx-topbar__lga-option ${lga?.id === l.id ? 'afx-topbar__lga-option--active' : ''}"
                          role="option"
                          aria-selected="${lga?.id === l.id}"
                          data-lga-id="${l.id}"
                          data-lga-name="${this.esc(l.name)}"
                          data-lga-state="${this.esc(l.state)}"
                        >
                          ${this.esc(l.name)}
                          <span class="afx-topbar__lga-state">${this.esc(l.state)}</span>
                        </li>
                      `).join('')
                  }
                </ul>
              </div>
            ` : ''}
          </div>

          <!-- Notification Bell -->
          <a
            href="/notifications"
            class="afx-topbar__icon-btn"
            aria-label="${unread > 0 ? `${unread} unread notifications` : 'Notifications'}"
            data-notif-btn
          >
            ${BELL_ICON}
            ${unread > 0
              ? `<span class="afx-topbar__badge" aria-hidden="true">${unread > 99 ? '99+' : unread}</span>`
              : ''
            }
          </a>

          <!-- Avatar / Profile -->
          <a href="/profile" class="afx-topbar__avatar-btn" aria-label="My profile">
            ${Avatar.html({ name: user?.name || '', size: 'sm' })}
          </a>

        </div>
      </header>
    `;
  }

  afterMount() {
    // Mobile menu
    this.delegate('[data-menu-btn]', 'click', () => {
      this.props.onMenuClick?.();
    });

    // LGA toggle
    this.delegate('[data-lga-toggle]', 'click', () => {
      this.setState({ showLGADropdown: !this.state.showLGADropdown, lgaSearch: '' });
      if (this.state.showLGADropdown) {
        requestAnimationFrame(() => this.$('.afx-topbar__lga-search-input')?.focus());
        this._bindOutsideClick();
      }
    });

    // LGA search
    this.delegate('.afx-topbar__lga-search-input', 'input', (e, input) => {
      this.state.lgaSearch = input.value;
      const filtered = this.state.lgaList.filter((l) =>
        l.name.toLowerCase().includes(input.value.toLowerCase())
      );
      const list = this.$('.afx-topbar__lga-list');
      if (list) {
        list.innerHTML = filtered.length === 0
          ? `<li class="afx-topbar__lga-empty">No LGAs found</li>`
          : filtered.map((l) => `
              <li class="afx-topbar__lga-option ${this.state.lga?.id === l.id ? 'afx-topbar__lga-option--active' : ''}"
                  role="option" data-lga-id="${l.id}" data-lga-name="${this.esc(l.name)}" data-lga-state="${this.esc(l.state)}">
                ${this.esc(l.name)}<span class="afx-topbar__lga-state">${this.esc(l.state)}</span>
              </li>`).join('');
      }
    });

    // LGA select
    this.delegate('[data-lga-id]', 'click', (e, el) => {
      const lga = {
        id: parseInt(el.dataset.lgaId, 10),
        name: el.dataset.lgaName,
        state: el.dataset.lgaState,
      };
      store.currentLGA = lga;
      // Also update user's LGA in the store
      if (store.currentUser) {
        store.currentUser = { ...store.currentUser, lgaId: lga.id, lgaName: lga.name };
      }
      this.setState({ lga, showLGADropdown: false, lgaSearch: '' });
    });

    // Subscribe to store changes
    this.subscribe(store, 'unreadNotificationCount', (count) => {
      this.setState({ unread: count });
    });

    this.subscribe(store, 'currentLGA', (lga) => {
      this.setState({ lga });
    });

    this.subscribe(store, 'lgaList', (list) => {
      this.setState({ lgaList: list });
    });
  }

  _bindOutsideClick() {
    const handler = (e) => {
      if (!this.el?.contains(e.target)) {
        this.setState({ showLGADropdown: false });
        document.removeEventListener('click', handler);
      }
    };
    setTimeout(() => document.addEventListener('click', handler), 0);
  }
}

// ─── Admin Topbar ─────────────────────────────────────────────────────────

export class AdminTopbar extends Component {
  static styles = '/components/layout/Topbar.css';
  constructor(props = {}) {
    super({
      title: '',
      breadcrumbs: [],   // [{ label, path? }]
      onMenuClick: null,
      ...props,
    });
  }

  render() {
    const { title, breadcrumbs, onMenuClick } = this.props;
    const admin = store.currentAdmin;

    const breadcrumbHtml = breadcrumbs?.length > 0
      ? `<nav class="afx-topbar__breadcrumb" aria-label="Breadcrumb">
           <ol class="afx-topbar__breadcrumb-list">
             ${breadcrumbs.map((crumb, i) => {
               const isLast = i === breadcrumbs.length - 1;
               return `
                 <li class="afx-topbar__breadcrumb-item">
                   ${crumb.path && !isLast
                     ? `<a href="${crumb.path}" class="afx-topbar__breadcrumb-link">${this.esc(crumb.label)}</a>`
                     : `<span class="afx-topbar__breadcrumb-current" ${isLast ? 'aria-current="page"' : ''}>${this.esc(crumb.label)}</span>`
                   }
                   ${!isLast ? `<span class="afx-topbar__breadcrumb-sep" aria-hidden="true">/</span>` : ''}
                 </li>
               `;
             }).join('')}
           </ol>
         </nav>`
      : (title ? `<h1 class="afx-topbar__title">${this.esc(title)}</h1>` : '');

    return `
      <header class="afx-topbar afx-topbar--admin" role="banner">
        <div class="afx-topbar__left">
          <button class="afx-topbar__menu-btn" aria-label="Open navigation" data-menu-btn>
            ${MENU_ICON}
          </button>
          ${breadcrumbHtml}
        </div>
        <div class="afx-topbar__right">
          <a href="/admin/settings" class="afx-topbar__avatar-btn" aria-label="Account settings">
            ${Avatar.html({ name: admin?.name || 'Admin', size: 'sm' })}
            <span class="afx-topbar__admin-name">${this.esc(admin?.name?.split(' ')[0] || 'Admin')}</span>
          </a>
        </div>
      </header>
    `;
  }

  afterMount() {
    this.delegate('[data-menu-btn]', 'click', () => {
      this.props.onMenuClick?.();
    });
  }
}
