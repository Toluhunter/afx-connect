/**
 * AFX Connect — Profile Page
 * Route: /profile
 * Guards: requireAuth + requireCitizen
 */

import { Component } from '../../../core/component.js';
import { WebLayout } from '../../../components/layout/BaseLayout.js';
import { Badge } from '../../../components/base/Badge.js';
import { Button } from '../../../components/base/Button.js';
import { store } from '../../../core/store.js';
import { router } from '../../../core/router.js';
import { formatDate } from '../../../utils/date.js';

export default class ProfilePage extends WebLayout {
  constructor(props) {
    super({ title: 'My Profile', ...props });
  }

  getContent() {
    const user = store.currentUser;
    if (!user) return '<p>Loading...</p>';

    const initials = user.name.split(' ').slice(0, 2).map((n) => n[0]?.toUpperCase()).join('');

    return `
      <div class="profile-page">
        <!-- Header -->
        <div class="profile-header">
          <div class="profile-avatar-wrap">
            <div class="profile-avatar" aria-label="${this.esc(user.name)}">${initials}</div>
            <button class="profile-avatar-edit" aria-label="Edit avatar" title="Edit profile picture">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                <path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/>
                <path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/>
              </svg>
            </button>
          </div>

          <div class="profile-info">
            <h1 class="profile-info__name">${this.esc(user.name)}</h1>
            <div class="profile-info__meta">
              ${Badge.html(user.status, Badge.variantFor(user.status))}
              ${user.isVerified ? Badge.html('Verified', 'official', 'sm') : Badge.html('Unverified', 'pending', 'sm')}
              <span class="profile-info__item">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z"/><circle cx="12" cy="10" r="3"/>
                </svg>
                ${this.esc(user.lgaName || '—')}
              </span>
              <span class="profile-info__item">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>
                </svg>
                Joined ${formatDate(user.createdAt)}
              </span>
            </div>
          </div>

          <div id="edit-btn-mount"></div>
        </div>

        <!-- Info card -->
        <div class="settings-section">
          <div class="settings-section__header">
            <p class="settings-section__title">Account Details</p>
          </div>
          <div class="settings-row">
            <span class="settings-row__label">Phone Number</span>
            <span class="settings-row__value">${this.esc(user.phone)}</span>
          </div>
          <div class="settings-row">
            <span class="settings-row__label">Local Government Area</span>
            <span class="settings-row__value">${this.esc(user.lgaName || '—')}</span>
          </div>
          <div class="settings-row">
            <span class="settings-row__label">Account Status</span>
            <span class="settings-row__value">${Badge.html(user.status, Badge.variantFor(user.status))}</span>
          </div>
          <div class="settings-row">
            <span class="settings-row__label">Phone Verified</span>
            <span class="settings-row__value">
              ${user.isVerified
                ? `<span style="color: var(--color-success)">✓ Verified</span>`
                : `<span style="color: var(--color-warning)">Not verified</span>`
              }
            </span>
          </div>
          <div class="settings-row">
            <span class="settings-row__label">Member Since</span>
            <span class="settings-row__value">${formatDate(user.createdAt)}</span>
          </div>
        </div>
      </div>
    `;
  }

  onContentReady() {
    const editBtn = this.addChild(new Button({
      label: 'Edit profile',
      variant: 'secondary',
      size: 'sm',
      onClick: () => router.push('/settings'),
    }));
    const mount = this.getContentEl()?.querySelector('#edit-btn-mount');
    if (mount) editBtn.mount(mount);
  }
}

// ─────────────────────────────────────────────────────────────────────────────

/**
 * AFX Connect — Trending Page
 * Route: /trending
 */
import { NewsCard } from '../../../components/base/Card.js';
import { Input } from '../../../components/base/Input.js';
import { api } from '../../../api/client.js';
import { setPageLoading } from '../../../core/store.js';

export class TrendingPage extends WebLayout {
  constructor(props) {
    super({ title: 'Trending', ...props });
    this.state = { items: [], loading: true, search: '' };
  }

  getContent() {
    return `<div id="trending-inner" class="trending-page"></div>`;
  }

  async onContentReady() {
    const lgaId = store.currentLGA?.id || 11;
    const res = await api.trending.getForLGA({ lgaId, perPage: 20 });
    this.state.items   = res.data || [];
    this.state.loading = false;
    this._render();
  }

  _render() {
    const inner = document.getElementById('trending-inner');
    if (!inner) return;

    const { items, search } = this.state;
    const filtered = search
      ? items.filter((i) => i.title.toLowerCase().includes(search.toLowerCase()))
      : items;

    inner.innerHTML = `
      <div class="afx-page-header">
        <div class="afx-page-header__text">
          <h1 class="afx-page-header__title">Trending News</h1>
          <p class="afx-page-header__subtitle">Top stories from ${this.esc(store.currentLGA?.name || 'your LGA')}.</p>
        </div>
      </div>

      <div id="search-mount" style="max-width: 480px; margin-bottom: var(--space-5);"></div>

      <div class="trending-list" id="trending-list"></div>
    `;

    // Search
    const searchInput = this.addChild(new Input({
      type: 'search',
      placeholder: 'Search trending stories…',
      value: search,
      onChange: (val) => { this.state.search = val; this._render(); },
    }));
    searchInput.mount(inner.querySelector('#search-mount'));

    // List
    const list = inner.querySelector('#trending-list');
    if (filtered.length === 0) {
      list.innerHTML = `<div class="home-empty"><p>No trending stories found.</p></div>`;
    } else {
      filtered.forEach((item) => {
        const card = this.addChild(new NewsCard({
          ...item,
          layout: 'horizontal',
          onClick: () => router.push(`/trending/${item.id}`),
        }));
        const wrap = document.createElement('div');
        list.appendChild(wrap);
        card.mount(wrap);
      });
    }
  }
}

export { TrendingPage as default };

// ─────────────────────────────────────────────────────────────────────────────

/**
 * AFX Connect — Reels Grid Page
 * Route: /reels
 */
import { ReelCard } from '../../../components/base/Card.js';

export class ReelsPage extends WebLayout {
  constructor(props) {
    super({ title: 'Reels', ...props });
    this.state = { reels: [], loading: true };
  }

  getContent() {
    return `<div id="reels-inner" class="reels-page"></div>`;
  }

  async onContentReady() {
    const lgaId = store.currentLGA?.id || 11;
    const res = await api.reels.getForLGA({ lgaId, perPage: 20 });
    this.state.reels   = res.data || [];
    this.state.loading = false;
    this._render();
  }

  _render() {
    const inner = document.getElementById('reels-inner');
    if (!inner) return;
    const { reels } = this.state;

    inner.innerHTML = `
      <div class="afx-page-header">
        <div class="afx-page-header__text">
          <h1 class="afx-page-header__title">Reels</h1>
          <p class="afx-page-header__subtitle">Short video updates from your LGA officials.</p>
        </div>
      </div>
      <div class="reels-grid" id="reels-grid"></div>
    `;

    const grid = inner.querySelector('#reels-grid');
    if (!reels.length) {
      grid.innerHTML = `<div class="home-empty"><p>No reels published yet for your LGA.</p></div>`;
      return;
    }

    reels.forEach((reel) => {
      const card = this.addChild(new ReelCard({
        ...reel,
        onClick: () => router.push(`/reels/${reel.id}`),
      }));
      const wrap = document.createElement('div');
      grid.appendChild(wrap);
      card.mount(wrap);
    });
  }
}

// ─────────────────────────────────────────────────────────────────────────────

/**
 * AFX Connect — Community Chat Page
 * Route: /chat
 */
import { ChatBubble } from '../../../components/base/Forms.js';
import { showToast } from '../../../core/store.js';

export class ChatPage extends WebLayout {
  constructor(props) {
    super({ title: 'Community Chat', ...props });
    this.state = { messages: [], sending: false, input: '' };
  }

  getContent() {
    return `
      <div class="chat-page">
        <div class="afx-page-header">
          <div class="afx-page-header__text">
            <h1 class="afx-page-header__title">Community Chat</h1>
            <p class="afx-page-header__subtitle">
              Report issues, ask questions, and get responses from your LGA support team.
            </p>
          </div>
        </div>

        <div class="chat-container">
          <div class="chat-messages" id="chat-messages" role="log" aria-live="polite" aria-label="Chat messages">
            <div class="chat-messages__empty" id="chat-empty">
              <div class="chat-messages__empty-icon" aria-hidden="true">
                <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" opacity="0.25">
                  <path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"/>
                </svg>
              </div>
              <p>Start a conversation with your LGA support team.</p>
              <p class="chat-messages__empty-sub">Typical response time: under 6 hours.</p>
            </div>
          </div>

          <div class="chat-input-bar">
            <div id="chat-input-mount" class="chat-input-wrap"></div>
            <button class="chat-send-btn" id="chat-send-btn" aria-label="Send message" type="button">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                <line x1="22" y1="2" x2="11" y2="13"/>
                <polygon points="22 2 15 22 11 13 2 9 22 2"/>
              </svg>
            </button>
          </div>
        </div>
      </div>
    `;
  }

  onContentReady() {
    // Mount text input
    this._chatInput = this.addChild(new Input({
      type: 'textarea',
      placeholder: 'Type your message…',
      name: 'chat_message',
      rows: 2,
      onEnter: () => this._sendMessage(),
    }));
    const mount = this.getContentEl()?.querySelector('#chat-input-mount');
    if (mount) this._chatInput.mount(mount);

    // Send button
    const sendBtn = this.getContentEl()?.querySelector('#chat-send-btn');
    if (sendBtn) {
      this.on(sendBtn, 'click', () => this._sendMessage());
    }
  }

  async _sendMessage() {
    const message = this._chatInput?.getValue()?.trim();
    if (!message) return;

    const user = store.currentUser;
    this._chatInput.setValue('');

    // Optimistic UI
    const messagesEl = this.getContentEl()?.querySelector('#chat-messages');
    const emptyEl = this.getContentEl()?.querySelector('#chat-empty');
    if (emptyEl) emptyEl.remove();

    const bubble = document.createElement('div');
    bubble.innerHTML = ChatBubble.html({
      message,
      senderName: user?.name,
      senderRole: 'citizen',
      variant: 'sent',
      timestamp: new Date().toISOString(),
    });
    messagesEl?.appendChild(bubble);
    messagesEl?.scrollTo({ top: messagesEl.scrollHeight, behavior: 'smooth' });

    const res = await api.chat.sendMessage({
      subject: message.slice(0, 50),
      message,
    });

    if (res.error) {
      showToast('error', 'Failed to send message. Please try again.');
      return;
    }

    // Simulate LGA auto-reply
    setTimeout(() => {
      const replyBubble = document.createElement('div');
      replyBubble.innerHTML = ChatBubble.html({
        message: 'Thank you for your message. A support agent will respond shortly.',
        senderName: 'AFX Support',
        senderRole: 'admin',
        variant: 'received',
        timestamp: new Date().toISOString(),
      });
      messagesEl?.appendChild(replyBubble);
      messagesEl?.scrollTo({ top: messagesEl.scrollHeight, behavior: 'smooth' });
    }, 1500);
  }
}
