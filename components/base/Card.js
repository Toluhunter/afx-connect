/**
 * AFX Connect — Card Components
 * ============================================================
 * Card        — base container card
 * StatCard    — dashboard metric card with trend indicator
 * NewsCard    — news article preview card
 * ReelCard    — reel thumbnail card with play overlay
 */

import { Component } from '../../core/component.js';
import { timeAgo, formatDate } from '../../utils/date.js';

// ── Icons ──────────────────────────────────────────────────────────────────
const TREND_UP = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/></svg>`;
const TREND_DOWN = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="23 18 13.5 8.5 8.5 13.5 1 6"/><polyline points="17 18 23 18 23 12"/></svg>`;
const PLAY_ICON = `<svg width="28" height="28" viewBox="0 0 24 24" fill="white" stroke="white" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><polygon points="5 3 19 12 5 21 5 3"/></svg>`;
const EYE_ICON = `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>`;
const CLOCK_ICON = `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>`;

// ─── Base Card ────────────────────────────────────────────────────────────

export class Card extends Component {
  static styles = '/components/base/Card.css';
  constructor(props = {}) {
    super({
      title: '',
      body: '',           // HTML string
      footer: '',
      padding: 'md',      // sm | md | lg | none
      shadow: 'sm',       // none | sm | md
      border: true,
      clickable: false,
      onClick: null,
      ...props,
    });
  }

  render() {
    const { title, body, footer, padding, shadow, border, clickable } = this.props;

    const classes = [
      'afx-card',
      `afx-card--pad-${padding}`,
      shadow !== 'none' ? `afx-card--shadow-${shadow}` : '',
      border ? 'afx-card--border' : '',
      clickable ? 'afx-card--clickable' : '',
    ].filter(Boolean).join(' ');

    return `
      <div class="${classes}" ${clickable ? 'role="button" tabindex="0"' : ''}>
        ${title ? `<div class="afx-card__header"><h3 class="afx-card__title">${this.esc(title)}</h3></div>` : ''}
        ${body ? `<div class="afx-card__body">${body}</div>` : ''}
        ${footer ? `<div class="afx-card__footer">${footer}</div>` : ''}
      </div>
    `;
  }

  afterMount() {
    if (this.props.clickable && this.props.onClick) {
      this.on(this.el, 'click', this.props.onClick);
      this.on(this.el, 'keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          this.props.onClick(e);
        }
      });
    }
  }
}

// ─── Stat Card ────────────────────────────────────────────────────────────

export class StatCard extends Component {
  static styles = '/components/base/Card.css';
  constructor(props = {}) {
    super({
      label: '',           // e.g. "Total Users"
      value: '',           // e.g. "84,203"
      trend: null,         // null | { direction: 'up'|'down', value: '12%', label: 'vs last week' }
      icon: null,          // SVG string
      iconColor: 'primary', // primary | success | warning | error | info
      ...props,
    });
  }

  render() {
    const { label, value, trend, icon, iconColor } = this.props;

    const trendHtml = trend
      ? `<div class="afx-stat-card__trend afx-stat-card__trend--${trend.direction}">
           ${trend.direction === 'up' ? TREND_UP : TREND_DOWN}
           <span>${this.esc(trend.value)}</span>
           ${trend.label ? `<span class="afx-stat-card__trend-label">${this.esc(trend.label)}</span>` : ''}
         </div>`
      : '';

    const iconHtml = icon
      ? `<div class="afx-stat-card__icon afx-stat-card__icon--${iconColor}">${icon}</div>`
      : '';

    return `
      <div class="afx-stat-card">
        <div class="afx-stat-card__content">
          <p class="afx-stat-card__label">${this.esc(label)}</p>
          <p class="afx-stat-card__value">${this.esc(String(value))}</p>
          ${trendHtml}
        </div>
        ${iconHtml}
      </div>
    `;
  }
}

// ─── News Card ────────────────────────────────────────────────────────────

export class NewsCard extends Component {
  static styles = '/components/base/Card.css';
  constructor(props = {}) {
    super({
      id: null,
      title: '',
      summary: '',
      category: '',
      imageUrl: null,
      publishedAt: null,
      views: 0,
      lgaName: '',
      onClick: null,
      layout: 'vertical',  // vertical | horizontal
      ...props,
    });
  }

  render() {
    const { id, title, summary, category, imageUrl,
      publishedAt, views, lgaName, layout } = this.props;

    const imagePlaceholder = `
      <div class="afx-news-card__img-placeholder" aria-hidden="true">
        <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" opacity="0.3">
          <rect x="2" y="2" width="20" height="20" rx="2"/>
          <path d="m21 15-5-5L5 21"/><circle cx="8.5" cy="8.5" r="1.5"/>
        </svg>
      </div>
    `;

    const imageHtml = imageUrl
      ? `<img class="afx-news-card__img" src="${this.esc(imageUrl)}" alt="${this.esc(title)}" loading="lazy" />`
      : imagePlaceholder;

    return `
      <article
        class="afx-news-card afx-news-card--${layout}"
        role="button"
        tabindex="0"
        aria-label="${this.esc(title)}"
        data-id="${id}"
      >
        <div class="afx-news-card__media">${imageHtml}</div>
        <div class="afx-news-card__content">
          ${category ? `<span class="afx-news-card__category">${this.esc(category)}</span>` : ''}
          <h3 class="afx-news-card__title">${this.esc(title)}</h3>
          ${summary ? `<p class="afx-news-card__summary">${this.esc(summary)}</p>` : ''}
          <div class="afx-news-card__meta">
            ${publishedAt ? `
              <span class="afx-news-card__meta-item">
                ${CLOCK_ICON}${timeAgo(publishedAt)}
              </span>` : ''}
            ${views != null ? `
              <span class="afx-news-card__meta-item">
                ${EYE_ICON}${Number(views).toLocaleString()}
              </span>` : ''}
            ${lgaName ? `<span class="afx-news-card__lga">${this.esc(lgaName)}</span>` : ''}
          </div>
        </div>
      </article>
    `;
  }

  afterMount() {
    const handler = () => this.props.onClick?.(this.props);
    this.on(this.el, 'click', handler);
    this.on(this.el, 'keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handler(); }
    });
  }
}

// ─── Reel Card ────────────────────────────────────────────────────────────

export class ReelCard extends Component {
  static styles = '/components/base/Card.css';
  constructor(props = {}) {
    super({
      id: null,
      title: '',
      thumbnailUrl: null,
      duration: 0,
      views: 0,
      publishedAt: null,
      lgaName: '',
      onClick: null,
      ...props,
    });
  }

  render() {
    const { id, title, thumbnailUrl, duration, views, publishedAt, lgaName } = this.props;

    const mins = Math.floor(duration / 60);
    const secs = duration % 60;
    const durationStr = `${mins}:${String(secs).padStart(2, '0')}`;

    const thumbHtml = thumbnailUrl
      ? `<img class="afx-reel-card__thumb" src="${this.esc(thumbnailUrl)}" alt="${this.esc(title)}" loading="lazy" />`
      : `<div class="afx-reel-card__thumb-placeholder" aria-hidden="true"></div>`;

    return `
      <article
        class="afx-reel-card"
        role="button"
        tabindex="0"
        aria-label="Play: ${this.esc(title)}"
        data-id="${id}"
      >
        <div class="afx-reel-card__media">
          ${thumbHtml}
          <div class="afx-reel-card__overlay" aria-hidden="true">
            <div class="afx-reel-card__play">${PLAY_ICON}</div>
          </div>
          <span class="afx-reel-card__duration">${this.esc(durationStr)}</span>
        </div>
        <div class="afx-reel-card__info">
          <p class="afx-reel-card__title">${this.esc(title)}</p>
          <div class="afx-reel-card__meta">
            ${views != null ? `<span class="afx-reel-card__views">${EYE_ICON}${Number(views).toLocaleString()}</span>` : ''}
            ${publishedAt ? `<span>${timeAgo(publishedAt)}</span>` : ''}
          </div>
        </div>
      </article>
    `;
  }

  afterMount() {
    const handler = () => this.props.onClick?.(this.props);
    this.on(this.el, 'click', handler);
    this.on(this.el, 'keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handler(); }
    });
  }
}