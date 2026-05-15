/**
 * AFX Connect Admin — User Management
 * Route: /admin/users
 * Guards: requireAdmin
 */

import { AdminLayout } from '../../../components/layout/BaseLayout.js';
import { Table } from '../../../components/base/Table.js';
import { Modal } from '../../../components/base/Modal.js';
import { Input } from '../../../components/base/Input.js';
import { Button } from '../../../components/base/Button.js';
import { Badge } from '../../../components/base/Badge.js';
import { Dropdown } from '../../../components/base/Forms.js';
import { Avatar } from '../../../components/base/UI.js';
import { store, showToast } from '../../../core/store.js';
import { api } from '../../../api/client.js';
import { formatDate, timeAgo } from '../../../utils/date.js';

// ── Row action icons ────────────────────────────────────────────────────────
const EYE_ICON = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>`;
const EDIT_ICON = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>`;
const BAN_ICON = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="4.93" y1="4.93" x2="19.07" y2="19.07"/></svg>`;

export default class UsersPage extends AdminLayout {
  constructor(props) {
    super({
      title: 'User Management',
      breadcrumbs: [{ label: 'Dashboard', path: '/admin' }, { label: 'Users' }],
      ...props,
    });
    this.state = {
      users: [],
      total: 0,
      page: 1,
      perPage: 20,
      search: '',
      statusFilter: '',
      loading: true,
      selectedUser: null,
    };
    this._table = null;
    this._viewModal = null;
    this._editModal = null;
    this._searchInput = null;
  }

  getContent() {
    return `<div id="users-inner" class="admin-users-page"></div>`;
  }

  async onContentReady() {
    const inner = document.getElementById('users-inner');
    if (!inner) return;

    // Page header
    inner.innerHTML = `
      <div class="afx-page-header">
        <div class="afx-page-header__text">
          <h1 class="afx-page-header__title">User Management</h1>
          <p class="afx-page-header__subtitle" id="users-count">Loading…</p>
        </div>
      </div>

      <!-- Filters bar -->
      <div class="admin-filters-bar">
        <div id="search-mount" class="admin-filters-bar__search"></div>
        <div id="status-filter-mount" class="admin-filters-bar__filter"></div>
      </div>

      <!-- Table -->
      <div id="users-table-mount"></div>

      <!-- Modals -->
      <div id="view-modal-mount"></div>
      <div id="edit-modal-mount"></div>
    `;

    // Search
    this._searchInput = this.addChild(new Input({
      type: 'search',
      placeholder: 'Search by name or phone…',
      onChange: (val) => {
        this.state.search = val;
        this.state.page = 1;
        this._loadUsers();
      },
    }));
    this._searchInput.mount(inner.querySelector('#search-mount'));

    // Status filter
    this._statusFilter = this.addChild(new Dropdown({
      placeholder: 'All statuses',
      options: [
        { value: '', label: 'All statuses' },
        { value: 'active', label: 'Active' },
        { value: 'suspended', label: 'Suspended' },
        { value: 'pending', label: 'Pending' },
      ],
      onChange: (opt) => {
        this.state.statusFilter = opt.value;
        this.state.page = 1;
        this._loadUsers();
      },
    }));
    this._statusFilter.mount(inner.querySelector('#status-filter-mount'));

    // Table
    this._table = this.addChild(new Table({
      columns: [
        {
          key: 'name',
          label: 'User',
          render: (val, row) => `
            <div class="admin-user-cell">
              ${Avatar.html({ name: val, size: 'sm' })}
              <div>
                <p class="admin-user-cell__name">${Table.prototype.constructor === Table ? val : val}</p>
                <p class="admin-user-cell__phone">${row.phone}</p>
              </div>
            </div>
          `.replace('</p>', `</p>`),
        },
        { key: 'lgaName', label: 'LGA' },
        {
          key: 'status',
          label: 'Status',
          render: (val) => Badge.html(val, Badge.variantFor(val)),
        },
        {
          key: 'isVerified',
          label: 'Verified',
          render: (val) => val
            ? `<span style="color:var(--color-success)">✓ Yes</span>`
            : `<span style="color:var(--color-warning)">No</span>`,
        },
        {
          key: 'createdAt',
          label: 'Joined',
          render: (val) => formatDate(val),
          sortable: true,
        },
        {
          key: 'lastSeen',
          label: 'Last seen',
          render: (val) => timeAgo(val),
        },
      ],
      data: [],
      loading: true,
      emptyTitle: 'No users found',
      emptyMessage: 'Try adjusting your search or filter.',
      rowActions: [
        { icon: EYE_ICON, label: 'View', onClick: (row) => this._openViewModal(row) },
        { icon: EDIT_ICON, label: 'Edit', onClick: (row) => this._openEditModal(row) },
        { icon: BAN_ICON, label: 'Suspend', variant: 'danger', onClick: (row) => this._toggleSuspend(row) },
      ],
      onSort: (key, dir) => {
        this.state.sortKey = key;
        this.state.sortDir = dir;
        this._loadUsers();
      },
      onPageChange: (page) => {
        this.state.page = page;
        this._loadUsers();
      },
    }));
    this._table.mount(inner.querySelector('#users-table-mount'));

    await this._loadUsers();
    this._setupModals(inner);
  }

  async _loadUsers() {
    this._table?.setLoading(true);
    const res = await api.users.adminList({
      page: this.state.page,
      perPage: this.state.perPage,
      search: this.state.search,
      status: this.state.statusFilter,
    });
    this._table?.setLoading(false);

    if (res.error) { showToast('error', res.error.message); return; }

    const countEl = document.getElementById('users-count');
    if (countEl) countEl.textContent = `${res.meta?.total || 0} registered citizens`;

    this._table?.setData(res.data, res.meta);
  }

  _setupModals(inner) {
    // View modal
    this._viewModal = this.addChild(new Modal({
      title: 'User Profile',
      size: 'md',
      body: '',
      footer: `
        <button class="afx-btn afx-btn--ghost afx-btn--md" data-modal-close>Close</button>
        <button class="afx-btn afx-btn--secondary afx-btn--md" id="view-to-edit-btn">Edit user</button>
      `,
    }));
    this._viewModal.mount(document.body, { append: true });

    // Edit modal
    this._editModal = this.addChild(new Modal({
      title: 'Edit User',
      size: 'md',
      body: '',
      footer: `
        <button class="afx-btn afx-btn--ghost afx-btn--md" data-modal-close>Cancel</button>
        <button class="afx-btn afx-btn--primary afx-btn--md" id="edit-save-btn">Save changes</button>
      `,
    }));
    this._editModal.mount(document.body, { append: true });
  }

  _openViewModal(user) {
    this.state.selectedUser = user;

    this._viewModal.setBody(`
      <div class="admin-user-profile">
        <div class="admin-user-profile__header">
          ${Avatar.html({ name: user.name, size: 'xl' })}
          <div>
            <h2 class="admin-user-profile__name">${this.esc(user.name)}</h2>
            <p class="admin-user-profile__phone">${this.esc(user.phone)}</p>
            <div class="admin-user-profile__badges">
              ${Badge.html(user.status, Badge.variantFor(user.status))}
              ${user.isVerified ? Badge.html('Verified', 'official', 'sm') : Badge.html('Unverified', 'pending', 'sm')}
            </div>
          </div>
        </div>
        <div class="admin-user-profile__details">
          ${[
        ['LGA', user.lgaName || '—'],
        ['Joined', formatDate(user.createdAt)],
        ['Last seen', timeAgo(user.lastSeen)],
        ['User ID', `#${user.id}`],
      ].map(([label, value]) => `
            <div class="admin-detail-row">
              <span class="admin-detail-row__label">${label}</span>
              <span class="admin-detail-row__value">${this.esc(String(value))}</span>
            </div>
          `).join('')}
        </div>
      </div>
    `);

    this._viewModal.open();

    const editBtn = this._viewModal.$('#view-to-edit-btn');
    if (editBtn) {
      this.on(editBtn, 'click', () => {
        this._viewModal.close();
        this._openEditModal(user);
      });
    }
  }

  _openEditModal(user) {
    this.state.selectedUser = user;
    this._editNameInput = null;
    this._editLGADropdown = null;

    this._editModal.setBody(`
      <div class="admin-edit-form" id="edit-form-fields">
        <div id="edit-name-mount"></div>
        <div id="edit-status-mount"></div>
      </div>
    `);

    this._editModal.open();

    // Name input
    this._editNameInput = this.addChild(new Input({
      label: 'Full name',
      value: user.name,
      name: 'edit_name',
    }));
    this._editNameInput.mount(this._editModal.$('#edit-name-mount'));

    // Status dropdown
    this._editStatusDropdown = this.addChild(new Dropdown({
      label: 'Account status',
      value: user.status,
      options: [
        { value: 'active', label: 'Active' },
        { value: 'suspended', label: 'Suspended' },
        { value: 'pending', label: 'Pending' },
      ],
    }));
    this._editStatusDropdown.mount(this._editModal.$('#edit-status-mount'));

    // Save button
    const saveBtn = this._editModal.$('#edit-save-btn');
    if (saveBtn) {
      this.on(saveBtn, 'click', () => this._saveEdit(user));
    }
  }

  async _saveEdit(user) {
    const name = this._editNameInput?.getValue()?.trim();
    const status = this._editStatusDropdown?.getValue();

    if (!name) { this._editNameInput?.setError('Name is required.'); return; }

    const saveBtn = this._editModal.$('#edit-save-btn');
    if (saveBtn) saveBtn.disabled = true;

    const res = await api.users.adminUpdate(user.id, { name, status });

    if (saveBtn) saveBtn.disabled = false;

    if (res.error) { showToast('error', res.error.message); return; }

    showToast('success', 'User updated successfully.');
    this._editModal.close();
    this._loadUsers();
  }

  async _toggleSuspend(user) {
    const isSuspended = user.status === 'suspended';
    const action = isSuspended ? 'reactivate' : 'suspend';

    if (!confirm(`Are you sure you want to ${action} ${user.name}?`)) return;

    const res = isSuspended
      ? await api.users.adminReactivate(user.id)
      : await api.users.adminSuspend(user.id);

    if (res.error) { showToast('error', res.error.message); return; }

    showToast('success', `User ${isSuspended ? 'reactivated' : 'suspended'} successfully.`);
    this._loadUsers();
  }
}