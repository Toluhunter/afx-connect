/**
 * AFX Connect — Reel Detail Page
 * Route: /reels/:id
 * Guards: requireAuth + requireCitizen
 */

import { Component } from '../../../core/component.js';
import { WebLayout } from '../../../components/layout/BaseLayout.js';
import { Badge } from '../../../components/base/Badge.js';
import { store, setPageLoading } from '../../../core/store.js';
import { router } from '../../../core/router.js';
import { api } from '../../../api/client.js';
import { timeAgo } from '../../../utils/date.js';

const PLAY_ICON = `<svg width="32" height="32" viewBox="0 0 24 24" fill="white" stroke="white" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><polygon points="5 3 19 12 5 21 5 3"/></svg>`;

export default class ReelDetailPage extends WebLayout {
  static styles = '/pages/web/app/Detail.css';
  constructor(props) {
    super({ title: 'Reel', ...props });
    this._reel = null;
    this.state = { isPlaying: false };
  }

  getContent() {
    return `<div id="reel-inner" class="reel-detail-page">
      ${this._renderSkeleton()}
    </div>`;
  }

  async onContentReady() {
    const id = parseInt(this.props.params?.id, 10);
    if (!id) { router.replace('/reels'); return; }

    setPageLoading(true);
    const res = await api.reels.getById(id);
    setPageLoading(false);

    if (res.error) {
      document.getElementById('reel-inner').innerHTML = `
        <div class="article-not-found">
          <p>This reel could not be found.</p>
          <a href="/reels" class="afx-btn afx-btn--ghost afx-btn--md">← Back to Reels</a>
        </div>
      `;
      return;
    }

    this._reel = res.data;
    this.setTitle(res.data.title);
    this._renderReel(res.data);
  }

  _renderReel(reel) {
    const inner = document.getElementById('reel-inner');
    if (!inner) return;

    const mins = Math.floor(reel.duration / 60);
    const secs = reel.duration % 60;
    const duration = `${mins}:${String(secs).padStart(2, '0')}`;

    inner.innerHTML = `
      <div class="reel-detail-layout">

        <!-- Video panel -->
        <div class="reel-detail-video-panel">
          <a href="/reels" class="article-back">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <polyline points="15 18 9 12 15 6"/>
            </svg>
            Back to Reels
          </a>

          <!-- Video player mock -->
          <div class="reel-player" id="reel-player" role="button" aria-label="Play ${this.esc(reel.title)}" tabindex="0">
            ${reel.thumbnailUrl
              ? `<img class="reel-player__thumb" src="${this.esc(reel.thumbnailUrl)}" alt="" loading="lazy" />`
              : `<div class="reel-player__placeholder" aria-hidden="true"></div>`
            }
            <div class="reel-player__overlay" id="reel-overlay">
              <div class="reel-player__play-btn" aria-hidden="true">${PLAY_ICON}</div>
            </div>
            <span class="reel-player__duration">${this.esc(duration)}</span>
          </div>

          <!-- Reel info -->
          <div class="reel-detail-info">
            <div class="reel-detail-info__badges">
              ${reel.lgaName ? Badge.html(reel.lgaName, 'official', 'sm') : ''}
            </div>
            <h1 class="reel-detail-info__title">${this.esc(reel.title)}</h1>
            <div class="reel-detail-info__meta">
              <span>
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>
                </svg>
                ${Number(reel.views).toLocaleString()} views
              </span>
              <span>${timeAgo(reel.publishedAt || reel.createdAt)}</span>
              ${reel.authorName ? `<span>By ${this.esc(reel.authorName)}</span>` : ''}
            </div>
            ${reel.description
              ? `<p class="reel-detail-info__desc">${this.esc(reel.description)}</p>`
              : ''
            }
          </div>
        </div>

        <!-- Comments panel -->
        <div class="reel-detail-comments-panel">
          <h2 class="reel-detail-comments__title">Comments</h2>
          <div class="reel-detail-comments__empty">
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" opacity="0.25" aria-hidden="true">
              <path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"/>
            </svg>
            <p>No comments yet.</p>
            <p class="reel-detail-comments__empty-sub">Be the first to share your thoughts.</p>
          </div>

          <!-- Comment input -->
          <div class="reel-detail-comment-input">
            <textarea
              class="reel-detail-comment-textarea"
              placeholder="Add a comment…"
              rows="2"
              aria-label="Add a comment"
            ></textarea>
            <button class="afx-btn afx-btn--primary afx-btn--sm" id="comment-submit-btn" type="button">Post</button>
          </div>
        </div>

      </div>
    `;

    // Play toggle
    const player = inner.querySelector('#reel-player');
    const overlay = inner.querySelector('#reel-overlay');
    if (player) {
      this.on(player, 'click', () => {
        this.state.isPlaying = !this.state.isPlaying;
        overlay.style.opacity = this.state.isPlaying ? '0' : '1';
        player.setAttribute('aria-label', this.state.isPlaying ? 'Pause' : `Play ${reel.title}`);
      });
      this.on(player, 'keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); player.click(); }
      });
    }
  }

  _renderSkeleton() {
    return `
      <div class="article-skeleton" aria-hidden="true">
        <div class="article-skeleton__back"></div>
        <div class="article-skeleton__hero" style="aspect-ratio:9/16;max-width:360px;margin:0 auto;"></div>
        <div class="article-skeleton__title"></div>
        <div class="article-skeleton__meta"></div>
      </div>
    `;
  }
}
