/**
 * AFX Connect — Trending Detail Page
 * Route: /trending/:id
 * Guards: requireAuth + requireCitizen
 */

import { Component } from '../../../core/component.js';
import { WebLayout } from '../../../components/layout/BaseLayout.js';
import { Badge } from '../../../components/base/Badge.js';
import { store, setPageLoading } from '../../../core/store.js';
import { router } from '../../../core/router.js';
import { api } from '../../../api/client.js';
import { formatDate, timeAgo } from '../../../utils/date.js';

export default class TrendingDetailPage extends WebLayout {
  static styles = '/pages/web/app/Detail.css';
  constructor(props) {
    super({ title: 'Article', ...props });
    this._article = null;
  }

  getContent() {
    return `<div id="article-inner" class="article-page">
      ${this._renderSkeleton()}
    </div>`;
  }

  async onContentReady() {
    const id = parseInt(this.props.params?.id, 10);
    if (!id) { router.replace('/trending'); return; }

    setPageLoading(true);

    // Try news first, then trending
    let res = await api.news.getById(id);
    if (res.error) res = await api.trending.getForLGA({ lgaId: store.currentLGA?.id || 11 });

    setPageLoading(false);

    // Find the item
    const item = res.data?.find ? res.data.find((i) => i.id === id) : res.data;

    if (!item) {
      document.getElementById('article-inner').innerHTML = `
        <div class="article-not-found">
          <p>This article could not be found.</p>
          <a href="/trending" class="afx-btn afx-btn--ghost afx-btn--md">← Back to Trending</a>
        </div>
      `;
      return;
    }

    this._article = item;
    this.setTitle(item.title);
    this._renderArticle(item);
  }

  _renderArticle(item) {
    const inner = document.getElementById('article-inner');
    if (!inner) return;

    inner.innerHTML = `
      <div class="article-container">

        <!-- Back link -->
        <a href="/trending" class="article-back">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <polyline points="15 18 9 12 15 6"/>
          </svg>
          Back to Trending
        </a>

        <!-- Category + badges -->
        <div class="article-meta-top">
          ${item.category ? Badge.html(item.category, Badge.variantFor(item.category)) : ''}
          ${item.lgaName ? Badge.html(item.lgaName, 'official', 'sm') : ''}
        </div>

        <!-- Title -->
        <h1 class="article-title">${this.esc(item.title)}</h1>

        <!-- Meta -->
        <div class="article-meta">
          ${item.publishedAt || item.createdAt
            ? `<span class="article-meta__item">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>
                </svg>
                ${timeAgo(item.publishedAt || item.createdAt)}
              </span>`
            : ''
          }
          ${item.views != null
            ? `<span class="article-meta__item">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>
                </svg>
                ${Number(item.views).toLocaleString()} views
              </span>`
            : ''
          }
          ${item.authorName
            ? `<span class="article-meta__item">By ${this.esc(item.authorName)}</span>`
            : ''
          }
        </div>

        <!-- Image placeholder / real image -->
        ${item.imageUrl
          ? `<img class="article-hero" src="${this.esc(item.imageUrl)}" alt="${this.esc(item.title)}" loading="lazy" />`
          : `<div class="article-hero-placeholder" aria-hidden="true">
               <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" opacity="0.25">
                 <rect x="2" y="2" width="20" height="20" rx="2"/>
                 <path d="m21 15-5-5L5 21"/><circle cx="8.5" cy="8.5" r="1.5"/>
               </svg>
             </div>`
        }

        <!-- Summary -->
        ${item.summary
          ? `<p class="article-summary">${this.esc(item.summary)}</p>`
          : ''
        }

        <!-- Body -->
        ${item.body
          ? `<div class="article-body">${this.esc(item.body)}</div>`
          : ''
        }

        <!-- Source link (for trending items) -->
        ${item.sourceUrl
          ? `<div class="article-source">
               <span>Source:</span>
               <a href="${this.esc(item.sourceUrl)}" data-external target="_blank" rel="noopener noreferrer">
                 ${this.esc(item.sourceName || item.sourceUrl)}
               </a>
             </div>`
          : ''
        }

      </div>
    `;
  }

  _renderSkeleton() {
    return `
      <div class="article-skeleton" aria-hidden="true">
        <div class="article-skeleton__back"></div>
        <div class="article-skeleton__title"></div>
        <div class="article-skeleton__title article-skeleton__title--short"></div>
        <div class="article-skeleton__meta"></div>
        <div class="article-skeleton__hero"></div>
        <div class="article-skeleton__body"></div>
        <div class="article-skeleton__body"></div>
        <div class="article-skeleton__body article-skeleton__body--short"></div>
      </div>
    `;
  }
}
