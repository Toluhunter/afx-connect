/**
 * AFX Connect — Notifications Page
 * Route: /notifications
 * Guards: requireAuth + requireCitizen
 * ============================================================
 */

import { Component } from '../../../core/component.js';
import { WebLayout } from '../../../components/layout/BaseLayout.js';
import { Badge } from '../../../components/base/Badge.js';
import { Button } from '../../../components/base/Button.js';
import { Tabs } from '../../../components/base/UI.js';
import { store, showToast } from '../../../core/store.js';
import { api } from '../../../api/client.js';
import { timeAgo } from '../../../utils/date.js';

const CATEGORIES = ['All', 'Official', 'Community', 'Security Alert', 'Event'];

export default class NotificationsPage extends WebLayout {
  static styles = '/pages/web/app/AppPages.css';
  constructor(props) {
    super({ title: 'Notifications', ...props });
    this.state = {
      notifications: [],
      activeCategory: 'All',
      loading: true,
    };
  }

  getContent() {
    return `<div id="notif-inner" class="notif-page"></div>`;
  }

  async onContentReady() {
    await this._loadNotifications();
    this._render();
  }

  async _loadNotifications() {
    const res = await api.notifications.getForUser();
    if (res.data) {
      this.state.notifications = res.data;
    }
    this.state.loading = false;
  }

  _render() {
    const inner = document.getElementById('notif-inner');
    if (!inner) return;

    const { notifications, activeCategory, loading } = this.state;
    const unread = notifications.filter((n) => !n.isRead).length;

    const filtered = activeCategory === 'All'
      ? notifications
      : notifications.filter((n) => n.category === activeCategory);

    inner.innerHTML = `
      <!-- Page header -->
      <div class="afx-page-header">
        <div class="afx-page-header__text">
          <h1 class="afx-page-header__title">Notifications</h1>
          ${unread > 0
            ? `<p class="afx-page-header__subtitle">${unread} unread notification${unread !== 1 ? 's' : ''}</p>`
            : `<p class="afx-page-header__subtitle">You're all caught up</p>`
          }
        </div>
        ${unread > 0 ? `<div class="afx-page-header__actions" id="mark-all-mount"></div>` : ''}
      </div>

      <!-- Category tabs -->
      <div id="tabs-mount" class="notif-tabs-wrap"></div>

      <!-- List -->
      <div class="notif-list" role="list" aria-label="Notifications" aria-live="polite">
        ${loading
          ? this._renderSkeleton()
          : filtered.length === 0
            ? this._renderEmpty(activeCategory)
            : filtered.map((n) => this._renderItem(n)).join('')
        }
      </div>
    `;

    // Mount tabs
    const tabsMount = inner.querySelector('#tabs-mount');
    if (tabsMount) {
      const tabs = this.addChild(new Tabs({
        tabs: CATEGORIES.map((c) => ({ key: c, label: c })),
        activeKey: activeCategory,
        onChange: (key) => {
          this.state.activeCategory = key;
          this._render();
        },
      }));
      tabs.mount(tabsMount);
    }

    // Mount mark-all-read button
    const markAllMount = inner.querySelector('#mark-all-mount');
    if (markAllMount) {
      const btn = this.addChild(new Button({
        label: 'Mark all as read',
        variant: 'ghost',
        size: 'sm',
        onClick: () => this._markAllRead(),
      }));
      btn.mount(markAllMount);
    }

    // Bind item click
    inner.querySelectorAll('[data-notif-id]').forEach((item) => {
      this.on(item, 'click', () => {
        const id = parseInt(item.dataset.notifId, 10);
        this._markRead(id);
      });
    });
  }

  _renderItem(notif) {
    const variant = Badge.variantFor(notif.category);
    return `
      <div
        class="notif-item ${!notif.isRead ? 'notif-item--unread' : ''}"
        role="listitem"
        data-notif-id="${notif.id}"
        tabindex="0"
        aria-label="${this.esc(notif.title)}"
      >
        <div class="notif-item__dot-wrap" aria-hidden="true">
          ${!notif.isRead ? `<span class="notif-item__dot"></span>` : `<span class="notif-item__dot-empty"></span>`}
        </div>
        <div class="notif-item__body">
          <div class="notif-item__header">
            ${Badge.html(notif.category, variant, 'sm')}
            <span class="notif-item__time">${timeAgo(notif.createdAt)}</span>
          </div>
          <p class="notif-item__title">${this.esc(notif.title)}</p>
          <p class="notif-item__text">${this.esc(notif.body)}</p>
        </div>
      </div>
    `;
  }

  _renderSkeleton() {
    return Array.from({ length: 5 }).map(() => `
      <div class="notif-skeleton" aria-hidden="true">
        <div class="notif-skeleton__dot"></div>
        <div class="notif-skeleton__content">
          <div class="notif-skeleton__badge"></div>
          <div class="notif-skeleton__title"></div>
          <div class="notif-skeleton__text"></div>
        </div>
      </div>
    `).join('');
  }

  _renderEmpty(category) {
    return `
      <div class="notif-empty">
        <div class="notif-empty__icon" aria-hidden="true">
          <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" opacity="0.25">
            <path d="M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9"/>
            <path d="M13.73 21a2 2 0 01-3.46 0"/>
          </svg>
        </div>
        <p class="notif-empty__title">No notifications</p>
        <p class="notif-empty__subtitle">
          ${category === 'All'
            ? 'You\'re all caught up. New notifications will appear here.'
            : `No ${category.toLowerCase()} notifications yet.`
          }
        </p>
      </div>
    `;
  }

  async _markRead(id) {
    const notif = this.state.notifications.find((n) => n.id === id);
    if (!notif || notif.isRead) return;

    notif.isRead = true;
    this.state.notifications = [...this.state.notifications];
    store.unreadNotificationCount = Math.max(0, (store.unreadNotificationCount || 0) - 1);

    this._render();
    await api.notifications.markRead(id);
  }

  async _markAllRead() {
    this.state.notifications = this.state.notifications.map((n) => ({ ...n, isRead: true }));
    store.unreadNotificationCount = 0;
    this._render();
    await api.notifications.markAllRead();
    showToast('success', 'All notifications marked as read.');
  }
}
