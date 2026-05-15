/**
 * AFX Connect — Table Component
 * ============================================================
 * Features:
 *   - Sortable column headers
 *   - Built-in pagination
 *   - Row actions (view, edit, delete)
 *   - Empty state
 *   - Loading skeleton
 *   - Responsive (horizontal scroll on mobile)
 *
 * Usage:
 *   const table = new Table({
 *     columns: [
 *       { key: 'name',   label: 'Name',   sortable: true },
 *       { key: 'status', label: 'Status', render: (val) => Badge.html(val, Badge.variantFor(val)) },
 *       { key: 'phone',  label: 'Phone' },
 *     ],
 *     data: [...],
 *     pagination: { page: 1, perPage: 20, total: 84 },
 *     onSort: (key, dir) => reload(key, dir),
 *     onPageChange: (page) => reload(page),
 *     rowActions: [
 *       { icon: EYE_SVG,  label: 'View',   onClick: (row) => viewUser(row) },
 *       { icon: EDIT_SVG, label: 'Edit',   onClick: (row) => editUser(row) },
 *       { icon: TRASH_SVG,label: 'Delete', variant: 'danger', onClick: (row) => deleteUser(row) },
 *     ],
 *   });
 */

import { Component } from '../../core/component.js';

// ── Icons ──────────────────────────────────────────────────────────────────
const SORT_DEFAULT = `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14M5 12l7-7 7 7"/></svg>`;
const SORT_ASC  = `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5M5 12l7-7 7 7"/></svg>`;
const SORT_DESC = `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14M5 12l7 7 7-7"/></svg>`;
const CHEVRON_LEFT  = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"/></svg>`;
const CHEVRON_RIGHT = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>`;

export class Table extends Component {
  static styles = '/components/base/Table.css';
  constructor(props = {}) {
    super({
      columns: [],         // [{ key, label, sortable, render, width, align }]
      data: [],            // array of row objects
      loading: false,
      emptyTitle: 'No data found',
      emptyMessage: 'There is nothing to display here yet.',
      pagination: null,    // null = no pagination | { page, perPage, total, totalPages }
      rowActions: [],      // [{ icon, label, variant, onClick }]
      onSort: null,        // (key, direction: 'asc'|'desc') => void
      onPageChange: null,  // (page) => void
      onRowClick: null,    // (row) => void — makes entire row clickable
      sortKey: null,
      sortDir: 'asc',
      ...props,
    });

    this.state = {
      sortKey: props.sortKey || null,
      sortDir: props.sortDir || 'asc',
    };
  }

  render() {
    const { columns, data, loading, emptyTitle, emptyMessage,
            pagination, rowActions, onRowClick } = this.props;
    const { sortKey, sortDir } = this.state;

    const hasActions = rowActions?.length > 0;
    const hasData    = data?.length > 0;

    return `
      <div class="afx-table-wrapper">
        <div class="afx-table-scroll">
          <table class="afx-table" role="grid">
            <thead class="afx-table__head">
              <tr>
                ${columns.map((col) => this._renderTh(col, sortKey, sortDir)).join('')}
                ${hasActions ? `<th class="afx-table__th afx-table__th--actions" scope="col">Actions</th>` : ''}
              </tr>
            </thead>
            <tbody class="afx-table__body">
              ${loading
                ? this._renderSkeleton(columns.length + (hasActions ? 1 : 0))
                : !hasData
                  ? this._renderEmpty(columns.length + (hasActions ? 1 : 0), emptyTitle, emptyMessage)
                  : data.map((row, i) => this._renderRow(row, i, columns, rowActions, !!onRowClick)).join('')
              }
            </tbody>
          </table>
        </div>

        ${pagination ? this._renderPagination(pagination) : ''}
      </div>
    `;
  }

  _renderTh(col, sortKey, sortDir) {
    const isActive = sortKey === col.key;
    const icon = !col.sortable
      ? ''
      : isActive
        ? (sortDir === 'asc' ? SORT_ASC : SORT_DESC)
        : SORT_DEFAULT;

    return `
      <th
        class="afx-table__th ${col.sortable ? 'afx-table__th--sortable' : ''} ${isActive ? 'afx-table__th--active' : ''}"
        scope="col"
        style="${col.width ? `width:${col.width}` : ''}"
        data-sort-key="${col.sortable ? col.key : ''}"
        aria-sort="${isActive ? (sortDir === 'asc' ? 'ascending' : 'descending') : 'none'}"
      >
        <span class="afx-table__th-inner">
          <span>${this.esc(col.label)}</span>
          ${col.sortable ? `<span class="afx-table__sort-icon">${icon}</span>` : ''}
        </span>
      </th>
    `;
  }

  _renderRow(row, index, columns, rowActions, clickable) {
    const rowId = row.id ?? index;
    const cells = columns.map((col) => {
      const value = row[col.key];
      const content = col.render ? col.render(value, row) : this.esc(String(value ?? '—'));
      return `
        <td
          class="afx-table__td"
          style="${col.align ? `text-align:${col.align}` : ''}"
        >
          ${content}
        </td>
      `;
    }).join('');

    const actionCells = rowActions?.length
      ? `<td class="afx-table__td afx-table__td--actions">
           <div class="afx-table__actions">
             ${rowActions.map((action) => `
               <button
                 class="afx-table__action-btn ${action.variant === 'danger' ? 'afx-table__action-btn--danger' : ''}"
                 title="${this.esc(action.label)}"
                 aria-label="${this.esc(action.label)}"
                 data-action="${this.esc(action.label)}"
                 data-row-id="${rowId}"
               >
                 ${action.icon}
               </button>
             `).join('')}
           </div>
         </td>`
      : '';

    return `
      <tr
        class="afx-table__row ${clickable ? 'afx-table__row--clickable' : ''}"
        data-row-id="${rowId}"
      >
        ${cells}
        ${actionCells}
      </tr>
    `;
  }

  _renderSkeleton(colCount) {
    return Array.from({ length: 5 }).map(() => `
      <tr class="afx-table__row">
        ${Array.from({ length: colCount }).map(() => `
          <td class="afx-table__td">
            <div class="afx-table__skeleton"></div>
          </td>
        `).join('')}
      </tr>
    `).join('');
  }

  _renderEmpty(colCount, title, message) {
    return `
      <tr>
        <td colspan="${colCount}" class="afx-table__empty-cell">
          <div class="afx-table__empty">
            <div class="afx-table__empty-icon" aria-hidden="true">
              <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" opacity="0.3">
                <rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8M12 17v4"/>
              </svg>
            </div>
            <p class="afx-table__empty-title">${this.esc(title)}</p>
            <p class="afx-table__empty-msg">${this.esc(message)}</p>
          </div>
        </td>
      </tr>
    `;
  }

  _renderPagination({ page, perPage, total, totalPages }) {
    const start = total === 0 ? 0 : (page - 1) * perPage + 1;
    const end   = Math.min(page * perPage, total);

    const pageNumbers = this._getPageNumbers(page, totalPages);

    return `
      <div class="afx-table__pagination">
        <span class="afx-table__pagination-info">
          ${total === 0 ? 'No results' : `${start}–${end} of ${total}`}
        </span>
        <div class="afx-table__pagination-controls">
          <button
            class="afx-table__page-btn afx-table__page-btn--nav"
            data-page="${page - 1}"
            ${page <= 1 ? 'disabled' : ''}
            aria-label="Previous page"
          >${CHEVRON_LEFT}</button>

          ${pageNumbers.map((p) =>
            p === '...'
              ? `<span class="afx-table__page-ellipsis">…</span>`
              : `<button
                   class="afx-table__page-btn ${p === page ? 'afx-table__page-btn--active' : ''}"
                   data-page="${p}"
                   aria-label="Page ${p}"
                   aria-current="${p === page ? 'page' : 'false'}"
                 >${p}</button>`
          ).join('')}

          <button
            class="afx-table__page-btn afx-table__page-btn--nav"
            data-page="${page + 1}"
            ${page >= totalPages ? 'disabled' : ''}
            aria-label="Next page"
          >${CHEVRON_RIGHT}</button>
        </div>
      </div>
    `;
  }

  _getPageNumbers(current, total) {
    if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
    if (current <= 4) return [1, 2, 3, 4, 5, '...', total];
    if (current >= total - 3) return [1, '...', total - 4, total - 3, total - 2, total - 1, total];
    return [1, '...', current - 1, current, current + 1, '...', total];
  }

  afterMount() {
    // Sort headers
    this.delegate('[data-sort-key]', 'click', (e, th) => {
      const key = th.dataset.sortKey;
      if (!key) return;
      const newDir = this.state.sortKey === key && this.state.sortDir === 'asc' ? 'desc' : 'asc';
      this.setState({ sortKey: key, sortDir: newDir });
      this.props.onSort?.(key, newDir);
    });

    // Pagination
    this.delegate('[data-page]', 'click', (e, btn) => {
      if (btn.disabled) return;
      const page = parseInt(btn.dataset.page, 10);
      if (!isNaN(page)) this.props.onPageChange?.(page);
    });

    // Row actions
    this.delegate('[data-action]', 'click', (e, btn) => {
      e.stopPropagation();
      const action = this.props.rowActions?.find((a) => a.label === btn.dataset.action);
      const rowId  = btn.dataset.rowId;
      const row    = this.props.data?.find((r, i) => String(r.id ?? i) === rowId);
      if (action && row) action.onClick(row);
    });

    // Row click
    if (this.props.onRowClick) {
      this.delegate('.afx-table__row--clickable', 'click', (e, row) => {
        const rowId = row.dataset.rowId;
        const rowData = this.props.data?.find((r, i) => String(r.id ?? i) === rowId);
        if (rowData) this.props.onRowClick(rowData);
      });
    }
  }

  /**
   * Updates table data and pagination without a full re-render.
   * @param {Array} data
   * @param {Object} [pagination]
   */
  setData(data, pagination) {
    this.props.data = data;
    if (pagination) this.props.pagination = pagination;
    this._rerender();
  }

  /** Sets loading state */
  setLoading(loading) {
    this.props.loading = loading;
    this._rerender();
  }
}