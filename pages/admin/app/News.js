/**
 * AFX Connect Admin — News Headlines
 * Route: /admin/news
 * Guards: requireAdmin
 */

import { AdminLayout } from '../../../components/layout/BaseLayout.js';
import { Table } from '../../../components/base/Table.js';
import { Modal } from '../../../components/base/Modal.js';
import { Input } from '../../../components/base/Input.js';
import { Button } from '../../../components/base/Button.js';
import { Badge } from '../../../components/base/Badge.js';
import { Dropdown } from '../../../components/base/Forms.js';
import { Tabs } from '../../../components/base/UI.js';
import { store, showToast } from '../../../core/store.js';
import { api } from '../../../api/client.js';
import { formatDate, timeAgo } from '../../../utils/date.js';

const EYE_ICON = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>`;
const EDIT_ICON = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>`;
const TRASH_ICON = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6"/><path d="M10 11v6M14 11v6"/><path d="M9 6V4a1 1 0 011-1h4a1 1 0 011 1v2"/></svg>`;

export default class NewsPage extends AdminLayout {
  constructor(props) {
    super({
      title: 'News Headlines',
      breadcrumbs: [{ label: 'Dashboard', path: '/admin' }, { label: 'News Headlines' }],
      ...props,
    });
    this.state = { page: 1, perPage: 20, statusFilter: '', loading: true };
    this._table = null;
    this._viewModal = null;
    this._createModal = null;
  }

  getContent() {
    return `<div id="news-inner" class="admin-news-page"></div>`;
  }

  async onContentReady() {
    const inner = document.getElementById('news-inner');
    if (!inner) return;

    inner.innerHTML = `
      <div class="afx-page-header">
        <div class="afx-page-header__text">
          <h1 class="afx-page-header__title">News Headlines</h1>
          <p class="afx-page-header__subtitle">Manage and publish official news for all LGAs.</p>
        </div>
        <div class="afx-page-header__actions">
          <div id="status-filter-mount" style="width:160px"></div>
          <div id="add-btn-mount"></div>
        </div>
      </div>
      <div id="news-table-mount"></div>
    `;

    // Status filter
    this.addChild(new Dropdown({
      placeholder: 'All statuses',
      options: [
        { value: '', label: 'All' },
        { value: 'published', label: 'Published' },
        { value: 'draft', label: 'Draft' },
      ],
      onChange: (opt) => { this.state.statusFilter = opt.value; this.state.page = 1; this._load(); },
    })).mount(inner.querySelector('#status-filter-mount'));

    // Add button
    this.addChild(new Button({
      label: 'Add headline',
      variant: 'primary',
      size: 'md',
      onClick: () => this._openCreateModal(),
    })).mount(inner.querySelector('#add-btn-mount'));

    // Table
    this._table = this.addChild(new Table({
      columns: [
        {
          key: 'title', label: 'Headline',
          render: (val, row) => `
            <div class="admin-content-meta">
              <p class="admin-content-meta__title">${this.esc(val)}</p>
              <p class="admin-content-meta__sub">${this.esc(row.lgaName)} · ${this.esc(row.category || '')}</p>
            </div>`,
        },
        { key: 'status', label: 'Status', render: (v) => Badge.html(v, Badge.variantFor(v)) },
        { key: 'authorName', label: 'Author' },
        { key: 'views', label: 'Views', render: (v) => Number(v || 0).toLocaleString(), sortable: true },
        { key: 'publishedAt', label: 'Published', render: (v) => v ? formatDate(v) : '—', sortable: true },
      ],
      data: [], loading: true,
      emptyTitle: 'No news items',
      emptyMessage: 'Create your first headline using the button above.',
      rowActions: [
        { icon: EYE_ICON, label: 'View', onClick: (row) => this._openViewModal(row) },
        { icon: EDIT_ICON, label: 'Edit', onClick: (row) => this._openEditModal(row) },
        { icon: TRASH_ICON, label: 'Delete', variant: 'danger', onClick: (row) => this._delete(row) },
      ],
      onPageChange: (p) => { this.state.page = p; this._load(); },
    }));
    this._table.mount(inner.querySelector('#news-table-mount'));

    await this._load();
    this._setupModals();
  }

  async _load() {
    this._table?.setLoading(true);
    const res = await api.news.adminList({ page: this.state.page, perPage: this.state.perPage, status: this.state.statusFilter });
    this._table?.setLoading(false);
    if (res.error) { showToast('error', res.error.message); return; }
    this._table?.setData(res.data, res.meta);
  }

  _setupModals() {
    this._viewModal = this.addChild(new Modal({
      title: 'News Article',
      size: 'lg',
      body: '',
      footer: `<button class="afx-btn afx-btn--ghost afx-btn--md" data-modal-close>Close</button>`,
    }));
    this._viewModal.mount(document.body, { append: true });

    this._createModal = this.addChild(new Modal({
      title: 'Add News Headline',
      size: 'lg',
      body: '',
      footer: `
        <button class="afx-btn afx-btn--ghost afx-btn--md" data-modal-close>Cancel</button>
        <button class="afx-btn afx-btn--secondary afx-btn--md" id="save-draft-btn">Save as draft</button>
        <button class="afx-btn afx-btn--primary afx-btn--md" id="publish-btn">Publish now</button>
      `,
      onClose: () => this._clearForm(),
    }));
    this._createModal.mount(document.body, { append: true });
  }

  _openViewModal(item) {
    this._viewModal.setBody(`
      <div class="admin-news-view">
        <div class="admin-news-view__meta">
          ${Badge.html(item.status, Badge.variantFor(item.status))}
          ${item.category ? Badge.html(item.category, 'official', 'sm') : ''}
          <span style="font-size:var(--font-size-xs);color:var(--color-text-muted);">
            ${item.lgaName} · ${item.publishedAt ? formatDate(item.publishedAt) : 'Not published'}
          </span>
        </div>
        <h2 class="admin-news-view__title">${this.esc(item.title)}</h2>
        <div class="admin-news-view__hero-placeholder" aria-hidden="true"></div>
        ${item.summary ? `<p class="admin-news-view__summary">${this.esc(item.summary)}</p>` : ''}
        ${item.body ? `<p class="admin-news-view__body">${this.esc(item.body)}</p>` : ''}
        <div class="admin-detail-row">
          <span class="admin-detail-row__label">Author</span>
          <span class="admin-detail-row__value">${this.esc(item.authorName || '—')}</span>
        </div>
        <div class="admin-detail-row">
          <span class="admin-detail-row__label">Views</span>
          <span class="admin-detail-row__value">${Number(item.views || 0).toLocaleString()}</span>
        </div>
      </div>
    `);
    this._viewModal.open();
  }

  _openCreateModal(existing = null) {
    this._editingItem = existing;
    if (existing) this._createModal.props.title = 'Edit Headline';

    this._createModal.setBody(`
      <div class="admin-content-form" id="news-form">
        <div id="title-mount"></div>
        <div id="summary-mount"></div>
        <div id="body-mount"></div>
        <div class="admin-content-form__row">
          <div id="lga-mount"></div>
          <div id="category-mount"></div>
        </div>
      </div>
    `);
    this._createModal.open();

    this._form = {
      title: this.addChild(new Input({ label: 'Headline title', value: existing?.title || '', name: 'title', required: true })),
      summary: this.addChild(new Input({ type: 'textarea', label: 'Summary', value: existing?.summary || '', name: 'summary', rows: 2 })),
      body: this.addChild(new Input({ type: 'textarea', label: 'Full body', value: existing?.body || '', name: 'body', rows: 5 })),
      lga: this.addChild(new Dropdown({ label: 'LGA', value: existing?.lgaId, options: (store.lgaList || []).map((l) => ({ value: l.id, label: l.name })), searchable: true })),
      category: this.addChild(new Dropdown({
        label: 'Category', value: existing?.category || '', options: [
          { value: 'Health', label: 'Health' }, { value: 'Infrastructure', label: 'Infrastructure' },
          { value: 'Education', label: 'Education' }, { value: 'Environment', label: 'Environment' },
          { value: 'Governance', label: 'Governance' }, { value: 'Security', label: 'Security' },
          { value: 'Community', label: 'Community' },
        ]
      })),
    };

    const modal = this._createModal;
    this._form.title.mount(modal.$('#title-mount'));
    this._form.summary.mount(modal.$('#summary-mount'));
    this._form.body.mount(modal.$('#body-mount'));
    this._form.lga.mount(modal.$('#lga-mount'));
    this._form.category.mount(modal.$('#category-mount'));

    const draftBtn = modal.$('#save-draft-btn');
    const publishBtn = modal.$('#publish-btn');
    if (draftBtn) this.on(draftBtn, 'click', () => this._submit('draft'));
    if (publishBtn) this.on(publishBtn, 'click', () => this._submit('published'));
  }

  _openEditModal(item) { this._openCreateModal(item); }

  async _submit(status) {
    const f = this._form;
    const title = f.title.getValue()?.trim();
    const summary = f.summary.getValue()?.trim();
    const body = f.body.getValue()?.trim();
    const lgaId = f.lga.getValue();
    const category = f.category.getValue();

    if (!title) { f.title.setError('Title is required.'); return; }
    if (!lgaId) { f.lga.setError('Please select an LGA.'); return; }

    const lga = store.lgaList?.find((l) => l.id === lgaId || l.id === Number(lgaId));
    const payload = { title, summary, body, lgaId: Number(lgaId), lgaName: lga?.name || '', category, status };

    const res = this._editingItem
      ? await api.news.adminUpdate(this._editingItem.id, payload)
      : await api.news.adminCreate(payload);

    if (res.error) { showToast('error', res.error.message); return; }

    showToast('success', status === 'published' ? 'Article published!' : 'Saved as draft.');
    this._createModal.close();
    this._load();
  }

  async _delete(item) {
    if (!confirm(`Delete "${item.title}"? This cannot be undone.`)) return;
    const res = await api.news.adminDelete(item.id);
    if (res.error) { showToast('error', res.error.message); return; }
    showToast('success', 'Article deleted.');
    this._load();
  }

  _clearForm() {
    this._editingItem = null;
    this._form = null;
  }
}