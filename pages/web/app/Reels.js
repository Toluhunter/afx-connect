/**
 * AFX Connect — Reels Page
 * Route: /reels
 * Guards: requireAuth + requireCitizen
 */

import { WebLayout } from '../../../components/layout/BaseLayout.js';
import { ReelCard } from '../../../components/base/Card.js';
import { store, setPageLoading } from '../../../core/store.js';
import { router } from '../../../core/router.js';
import { api } from '../../../api/client.js';

export default class ReelsPage extends WebLayout {
  static styles = '/pages/web/app/AppPages2.css';
  constructor(props) {
    super({ title: 'Reels', ...props });
    this.state = { reels: [], loading: true };
  }

  getContent() {
    return `<div id="reels-inner" class="reels-page"></div>`;
  }

  async onContentReady() {
    setPageLoading(true);
    const lgaId = store.currentLGA?.id || 11;
    const res = await api.reels.getForLGA({ lgaId, perPage: 24 });
    this.state.reels   = res.data || [];
    this.state.loading = false;
    setPageLoading(false);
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
          <p class="afx-page-header__subtitle">
            Short video updates from ${this.esc(store.currentLGA?.name || 'your LGA')} officials.
          </p>
        </div>
      </div>
      <div class="reels-grid" id="reels-grid"></div>
    `;

    const grid = inner.querySelector('#reels-grid');

    if (!reels.length) {
      grid.innerHTML = `
        <div class="home-empty">
          <p>No reels published yet for your LGA.</p>
          <p style="font-size:var(--font-size-xs);color:var(--color-text-muted);margin-top:var(--space-2);">
            Check back soon — your LGA team is working on it.
          </p>
        </div>
      `;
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
