/**
 * AFX Connect — Home Feed Page
 * Route: /home
 * Guards: requireAuth + requireCitizen
 * ============================================================
 * Sections: Welcome banner | Trending highlights | Latest news | Reels preview
 */

import { Component } from '../../../core/component.js';
import { WebLayout } from '../../../components/layout/BaseLayout.js';
import { NewsCard } from '../../../components/base/Card.js';
import { ReelCard } from '../../../components/base/Card.js';
import { Badge } from '../../../components/base/Badge.js';
import { store, setPageLoading } from '../../../core/store.js';
import { router } from '../../../core/router.js';
import { api } from '../../../api/client.js';
import { timeAgo } from '../../../utils/date.js';

export default class HomePage extends WebLayout {
  static styles = '/pages/web/app/Home.css';
  constructor(props) {
    super({ title: 'Home', ...props });
    this._data = { news: [], trending: [], reels: [] };
  }

  getContent() {
    return `<div id="home-inner" class="home-page">
      ${this._renderSkeleton()}
    </div>`;
  }

  // async onContentReady() {
  //   await this._loadData();
  //   this._renderHome();
  // }

  async afterMount() {
    super.afterMount();
    await this._loadData();
    this._renderHome();
  }

  async _loadData() {
    setPageLoading(true);
    const lgaId = store.currentLGA?.id || 11;

    const [newsRes, trendingRes, reelsRes] = await Promise.all([
      api.news.getForLGA({ lgaId, perPage: 4 }),
      api.trending.getForLGA({ lgaId, perPage: 3 }),
      api.reels.getForLGA({ lgaId, perPage: 4 }),
    ]);

    this._data = {
      news:     newsRes.data     || [],
      trending: trendingRes.data || [],
      reels:    reelsRes.data    || [],
    };
    setPageLoading(false);
  }

  _renderHome() {
    const inner = document.getElementById('home-inner');
    if (!inner) return;

    const user = store.currentUser;
    const lga  = store.currentLGA;
    const { news, trending, reels } = this._data;

    inner.innerHTML = `
      <!-- Welcome Banner -->
      <div class="home-banner">
        <div class="home-banner__text">
          <h2 class="home-banner__greeting">
            Good ${this._getGreeting()}, ${this.esc(user?.name?.split(' ')[0] || 'there')} 👋
          </h2>
          <p class="home-banner__lga">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z"/><circle cx="12" cy="10" r="3"/>
            </svg>
            ${this.esc(lga?.name || 'Your LGA')} · Lagos
          </p>
        </div>
        <div class="home-banner__badge">
          ${Badge.html('Official', 'official', 'sm')}
        </div>
      </div>

      <!-- Trending Highlights -->
      ${trending.length ? `
        <section class="afx-section" aria-labelledby="trending-heading">
          <div class="afx-section__header">
            <h2 class="afx-section__title" id="trending-heading">🔥 Trending Now</h2>
            <a href="/trending" class="afx-section__link">See all</a>
          </div>
          <div class="home-trending-list">
            ${trending.map((item, i) => `
              <a href="/trending/${item.id}" class="home-trending-item" aria-label="${this.esc(item.title)}">
                <span class="home-trending-item__rank" aria-hidden="true">${String(i + 1).padStart(2, '0')}</span>
                <div class="home-trending-item__content">
                  <p class="home-trending-item__title">${this.esc(item.title)}</p>
                  <div class="home-trending-item__meta">
                    ${Badge.html(item.category, 'official', 'sm')}
                    <span class="home-trending-item__time">${timeAgo(item.createdAt)}</span>
                  </div>
                </div>
                <span class="home-trending-item__arrow" aria-hidden="true">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                    <polyline points="9 18 15 12 9 6"/>
                  </svg>
                </span>
              </a>
            `).join('')}
          </div>
        </section>
      ` : ''}

      <!-- Latest News -->
      <section class="afx-section" aria-labelledby="news-heading">
        <div class="afx-section__header">
          <h2 class="afx-section__title" id="news-heading">📰 Latest from ${this.esc(lga?.name || 'your LGA')}</h2>
          <a href="/trending" class="afx-section__link">See all</a>
        </div>
        <div id="news-grid" class="home-news-grid"></div>
      </section>

      <!-- Reels Preview -->
      ${reels.length ? `
        <section class="afx-section" aria-labelledby="reels-heading">
          <div class="afx-section__header">
            <h2 class="afx-section__title" id="reels-heading">🎬 Reels</h2>
            <a href="/reels" class="afx-section__link">See all</a>
          </div>
          <div id="reels-grid" class="home-reels-grid"></div>
        </section>
      ` : ''}
    `;

    // Mount NewsCard instances
    const newsGrid = document.getElementById('news-grid');
    if (newsGrid) {
      if (news.length === 0) {
        newsGrid.innerHTML = `
          <div class="home-empty">
            <p>No news published yet for ${this.esc(lga?.name || 'your LGA')}.</p>
          </div>
        `;
      } else {
        news.forEach((item) => {
          const card = this.addChild(new NewsCard({
            ...item,
            layout: 'horizontal',
            onClick: () => router.push(`/trending/${item.id}`),
          }));
          const wrap = document.createElement('div');
          newsGrid.appendChild(wrap);
          card.mount(wrap);
        });
      }
    }

    // Mount ReelCard instances
    const reelsGrid = document.getElementById('reels-grid');
    if (reelsGrid && reels.length) {
      reels.forEach((reel) => {
        const card = this.addChild(new ReelCard({
          ...reel,
          onClick: () => router.push(`/reels/${reel.id}`),
        }));
        const wrap = document.createElement('div');
        reelsGrid.appendChild(wrap);
        card.mount(wrap);
      });
    }
  }

  _renderSkeleton() {
    return `
      <div class="home-skeleton" aria-hidden="true">
        <div class="home-skeleton__banner"></div>
        <div class="home-skeleton__section-title"></div>
        ${Array.from({ length: 3 }).map(() => `<div class="home-skeleton__card"></div>`).join('')}
        <div class="home-skeleton__section-title"></div>
        ${Array.from({ length: 4 }).map(() => `<div class="home-skeleton__card home-skeleton__card--news"></div>`).join('')}
      </div>
    `;
  }

  _getGreeting() {
    const h = new Date().getHours();
    if (h < 12) return 'morning';
    if (h < 17) return 'afternoon';
    return 'evening';
  }
}
