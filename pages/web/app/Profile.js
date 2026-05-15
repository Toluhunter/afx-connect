/**
 * AFX Connect — Profile Page
 * Route: /profile
 * Guards: requireAuth + requireCitizen
 */

import { WebLayout } from '../../../components/layout/BaseLayout.js';
import { Badge } from '../../../components/base/Badge.js';
import { Button } from '../../../components/base/Button.js';
import { store } from '../../../core/store.js';
import { router } from '../../../core/router.js';
import { formatDate } from '../../../utils/date.js';

const MAP_ICON = `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z"/><circle cx="12" cy="10" r="3"/></svg>`;
const CAL_ICON = `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>`;
const PHONE_ICON = `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 16.92v3a2 2 0 01-2.18 2 19.79 19.79 0 01-8.63-3.07 19.5 19.5 0 01-6-6A19.79 19.79 0 012.12 4.18 2 2 0 014.11 2h3a2 2 0 012 1.72c.127.96.361 1.903.7 2.81a2 2 0 01-.45 2.11L8.09 9.91a16 16 0 006 6l1.27-1.27a2 2 0 012.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0122 16.92z"/></svg>`;
const EDIT_ICON = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>`;

export default class ProfilePage extends WebLayout {
  static styles = '/pages/web/app/AppPages.css';
  constructor(props) {
    super({ title: 'My Profile', ...props });
  }

  getContent() {
    const user = store.currentUser;
    if (!user) return `<div class="article-not-found"><p>Could not load profile.</p></div>`;

    const initials = user.name
      .split(' ')
      .slice(0, 2)
      .map((n) => n[0]?.toUpperCase() || '')
      .join('');

    return `
      <div class="profile-page">

        <!-- Header card -->
        <div class="profile-header">
          <div class="profile-avatar-wrap">
            <div class="profile-avatar" role="img" aria-label="${this.esc(user.name)}'s avatar">
              ${initials}
            </div>
            <button
              class="profile-avatar-edit"
              aria-label="Edit profile picture"
              title="Change avatar"
              id="avatar-edit-btn"
            >
              ${EDIT_ICON}
            </button>
          </div>

          <div class="profile-info">
            <h1 class="profile-info__name">${this.esc(user.name)}</h1>
            <div class="profile-info__meta">
              ${Badge.html(user.status, Badge.variantFor(user.status))}
              ${user.isVerified
                ? Badge.html('Verified', 'official', 'sm')
                : Badge.html('Unverified', 'pending', 'sm')
              }
              <span class="profile-info__item">
                ${MAP_ICON}
                ${this.esc(user.lgaName || '—')}
              </span>
              <span class="profile-info__item">
                ${CAL_ICON}
                Joined ${formatDate(user.createdAt)}
              </span>
            </div>
          </div>

          <div id="edit-profile-btn-mount"></div>
        </div>

        <!-- Details card -->
        <div class="settings-section">
          <div class="settings-section__header">
            <p class="settings-section__title">Account Details</p>
          </div>

          <div class="settings-row">
            <span class="settings-row__label">Full name</span>
            <span class="settings-row__value">${this.esc(user.name)}</span>
          </div>

          <div class="settings-row">
            <div class="settings-row__label-group">
              <span class="settings-row__label">Phone number</span>
            </div>
            <span class="settings-row__value">
              ${PHONE_ICON}
              ${this.esc(user.phone)}
            </span>
          </div>

          <div class="settings-row">
            <span class="settings-row__label">Local Government Area</span>
            <span class="settings-row__value">
              ${MAP_ICON}
              ${this.esc(user.lgaName || '—')}
            </span>
          </div>

          <div class="settings-row">
            <span class="settings-row__label">Account status</span>
            <span class="settings-row__value">
              ${Badge.html(user.status, Badge.variantFor(user.status))}
            </span>
          </div>

          <div class="settings-row">
            <span class="settings-row__label">Phone verified</span>
            <span class="settings-row__value">
              ${user.isVerified
                ? `<span style="color:var(--color-success);display:flex;align-items:center;gap:4px;">
                     <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>
                     Verified
                   </span>`
                : `<span style="color:var(--color-warning);">Not verified</span>`
              }
            </span>
          </div>

          <div class="settings-row">
            <span class="settings-row__label">Member since</span>
            <span class="settings-row__value">${formatDate(user.createdAt)}</span>
          </div>
        </div>

      </div>
    `;
  }

  async afterMount() {
    super.afterMount();
    // Edit profile button
    const mount = this.getContentEl()?.querySelector('#edit-profile-btn-mount');
    if (mount) {
      const btn = this.addChild(new Button({
        label: 'Edit profile',
        variant: 'secondary',
        size: 'sm',
        onClick: () => router.push('/settings'),
      }));
      btn.mount(mount);
    }

    // Avatar edit — navigate to settings for now
    const avatarBtn = this.getContentEl()?.querySelector('#avatar-edit-btn');
    if (avatarBtn) {
      this.on(avatarBtn, 'click', () => router.push('/settings'));
    }
  }
}
