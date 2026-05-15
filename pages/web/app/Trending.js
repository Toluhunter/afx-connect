/**
 * AFX Connect — Trending Page
 * Route: /trending
 * Guards: requireAuth + requireCitizen
 */

import { WebLayout } from '../../../components/layout/BaseLayout.js';
import { NewsCard } from '../../../components/base/Card.js';
import { Input } from '../../../components/base/Input.js';
import { store, setPageLoading } from '../../../core/store.js';
import { router } from '../../../core/router.js';
import { api } from '../../../api/client.js';

export default class TrendingPage extends WebLayout {
  static styles = '/pages/web/app/AppPages2.css';
  constructor(props) {
    super({ title: 'Trending', ...props });
    this.state = { items: [], loading: true, search: '' };
  }

  getContent() {
    return `<div id="trending-inner" class="trending-page"></div>`;
  }

  async onContentReady() {
    setPageLoading(true);
    const lgaId = store.currentLGA?.id || 11;

    const [newsRes, trendingRes] = await Promise.all([
      api.news.getForLGA({ lgaId, perPage: 20 }),
      api.trending.getForLGA({ lgaId, perPage: 20 }),
    ]);

    const news     = (newsRes.data     || []).map((i) => ({ ...i, _source: 'news' }));
    const trending = (trendingRes.data || []).map((i) => ({ ...i, _source: 'trending' }));
    const all = [...trending, ...news].sort(
      (a, b) => new Date(b.publishedAt || b.createdAt) - new Date(a.publishedAt || a.createdAt)
    );

    this.state.items   = all;
    this.state.loading = false;
    setPageLoading(false);
    this._render();
  }

  _render() {
    const inner = document.getElementById('trending-inner');
    if (!inner) return;

    // Unmount previous card children on re-render
    this._children = this._children.filter((c) => c.constructor.name !== 'NewsCard');

    const { items, search } = this.state;
    const filtered = search
      ? items.filter((i) => i.title.toLowerCase().includes(search.toLowerCase()))
      : items;

    inner.innerHTML = `
      <div class="afx-page-header">
        <div class="afx-page-header__text">
          <h1 class="afx-page-header__title">Trending</h1>
          <p class="afx-page-header__subtitle">
            Top stories from ${this.esc(store.currentLGA?.name || 'your LGA')}.
          </p>
        </div>
      </div>
      <div id="trending-search-mount" style="max-width:480px;margin-bottom:var(--space-5);"></div>
      <div class="trending-list" id="trending-list"></div>
    `;

    const searchMount = inner.querySelector('#trending-search-mount');
    const searchInput = this.addChild(new Input({
      type: 'search',
      placeholder: 'Search stories…',
      value: search,
      onChange: (val) => {
        this.state.search = val;
        this._render();
      },
    }));
    searchInput.mount(searchMount);

    const list = inner.querySelector('#trending-list');
    if (!filtered.length) {
      list.innerHTML = `<div class="home-empty"><p>No stories found for your LGA yet.</p></div>`;
      return;
    }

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
