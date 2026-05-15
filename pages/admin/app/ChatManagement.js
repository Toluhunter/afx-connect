/**
 * AFX Connect Admin — Chat Management
 * Route: /admin/chat
 * Guards: requireAdmin
 * ============================================================
 * Left panel:  ticket queue (filterable by status)
 * Right panel: active thread with reply bar
 */

import { AdminLayout } from '../../../components/layout/BaseLayout.js';
import { Input } from '../../../components/base/Input.js';
import { Button } from '../../../components/base/Button.js';
import { Badge } from '../../../components/base/Badge.js';
import { Tabs } from '../../../components/base/UI.js';
import { Modal } from '../../../components/base/Modal.js';
import { ChatBubble } from '../../../components/base/Forms.js';
import { store, showToast } from '../../../core/store.js';
import { api } from '../../../api/client.js';
import { timeAgo, formatDateTime } from '../../../utils/date.js';

const QUEUE_TABS = [
  { key: '',         label: 'All' },
  { key: 'open',     label: 'Open' },
  { key: 'active',   label: 'Active' },
  { key: 'flagged',  label: 'Flagged' },
  { key: 'resolved', label: 'Resolved' },
];

export default class ChatManagementPage extends AdminLayout {
  // static styles = '/pages/admin/app/AdminShared.css';
  // static dependencies = ['/components/base/Forms.css'];
  constructor(props) {
    super({
      title: 'Chat & Support',
      breadcrumbs: [{ label: 'Dashboard', path: '/admin' }, { label: 'Chat Management' }],
      ...props,
    });
    this.state = {
      tickets:        [],
      activeTicket:   null,
      messages:       [],
      statusFilter:   '',
      loadingTickets: true,
      loadingMsgs:    false,
      sending:        false,
    };
    this._replyInput  = null;
    this._transcriptModal = null;
  }

  getContent() {
    return `<div id="chat-mgmt-inner" class="admin-chat-page"></div>`;
  }

  async onContentReady() {
    const inner = document.getElementById('chat-mgmt-inner');
    if (!inner) return;

    inner.innerHTML = `
      <div class="afx-page-header">
        <div class="afx-page-header__text">
          <h1 class="afx-page-header__title">Chat & Support</h1>
          <p class="afx-page-header__subtitle">Manage citizen support tickets and conversations.</p>
        </div>
      </div>

      <!-- Tabs -->
      <div id="chat-tabs-mount" style="margin-bottom:var(--space-4);"></div>

      <!-- Layout: queue + thread -->
      <div class="admin-chat-layout">

        <!-- Queue -->
        <div class="admin-chat-queue">
          <div class="admin-chat-queue__header">
            <p class="admin-chat-queue__title">Ticket Queue</p>
          </div>
          <div class="admin-chat-queue__list" id="ticket-list" role="list" aria-label="Support tickets"></div>
        </div>

        <!-- Thread panel -->
        <div class="admin-chat-thread" id="chat-thread">
          <div class="admin-chat-thread__empty" id="thread-empty">
            <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" opacity="0.25" aria-hidden="true">
              <path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"/>
            </svg>
            <p>Select a ticket to view the conversation.</p>
          </div>
        </div>

      </div>
    `;

    // Tabs
    const tabsMount = inner.querySelector('#chat-tabs-mount');
    const tabs = this.addChild(new Tabs({
      tabs: QUEUE_TABS,
      activeKey: '',
      onChange: (key) => {
        this.state.statusFilter = key;
        this.state.activeTicket = null;
        this._loadTickets();
        this._resetThread();
      },
    }));
    tabs.mount(tabsMount);

    await this._loadTickets();
    this._setupTranscriptModal();
  }

  async _loadTickets() {
    this.state.loadingTickets = true;
    const list = document.getElementById('ticket-list');
    if (list) list.innerHTML = this._renderTicketSkeletons();

    const res = await api.chat.adminListTickets({
      status:  this.state.statusFilter,
      perPage: 30,
    });
    this.state.loadingTickets = false;

    if (res.error) { showToast('error', res.error.message); return; }
    this.state.tickets = res.data || [];
    this._renderTicketList();
  }

  _renderTicketList() {
    const list = document.getElementById('ticket-list');
    if (!list) return;

    if (!this.state.tickets.length) {
      list.innerHTML = `<div class="admin-chat-thread__empty" style="padding:var(--space-8);"><p>No tickets found.</p></div>`;
      return;
    }

    list.innerHTML = this.state.tickets.map((t) => `
      <div
        class="admin-chat-ticket ${this.state.activeTicket?.id === t.id ? 'admin-chat-ticket--active' : ''}"
        data-ticket-id="${t.id}"
        role="listitem"
        tabindex="0"
        aria-label="Ticket from ${this.esc(t.userName)}: ${this.esc(t.subject)}"
      >
        <div class="admin-chat-ticket__top">
          <span class="admin-chat-ticket__name">${this.esc(t.userName)}</span>
          <span class="admin-chat-ticket__time">${timeAgo(t.updatedAt)}</span>
        </div>
        <p class="admin-chat-ticket__subject">${this.esc(t.subject)}</p>
        <div style="display:flex;align-items:center;justify-content:space-between;gap:var(--space-2);">
          <p class="admin-chat-ticket__last">${this.esc(t.lastMessage)}</p>
          ${Badge.html(t.status, Badge.variantFor(t.status), 'sm')}
        </div>
      </div>
    `).join('');

    // Bind click
    list.querySelectorAll('[data-ticket-id]').forEach((el) => {
      this.on(el, 'click', () => {
        const id = parseInt(el.dataset.ticketId, 10);
        const ticket = this.state.tickets.find((t) => t.id === id);
        if (ticket) this._openThread(ticket);
      });
      this.on(el, 'keydown', (e) => {
        if (e.key === 'Enter') el.click();
      });
    });
  }

  async _openThread(ticket) {
    this.state.activeTicket = ticket;
    this._renderTicketList(); // re-render to highlight active

    this.state.loadingMsgs = true;
    this._renderThread(ticket, []);

    const res = await api.chat.getMessages(ticket.id);
    this.state.messages    = res.data || [];
    this.state.loadingMsgs = false;
    this._renderThread(ticket, this.state.messages);
  }

  _renderThread(ticket, messages) {
    const thread = document.getElementById('chat-thread');
    if (!thread) return;

    thread.innerHTML = `
      <!-- Thread header -->
      <div class="admin-chat-thread__header">
        <div class="admin-chat-thread__info">
          <p class="admin-chat-thread__name">${this.esc(ticket.userName)}</p>
          <p class="admin-chat-thread__subject">${this.esc(ticket.subject)}</p>
        </div>
        <div style="display:flex;align-items:center;gap:var(--space-2);">
          ${Badge.html(ticket.status, Badge.variantFor(ticket.status))}
          <button class="afx-btn afx-btn--ghost afx-btn--sm" id="view-transcript-btn" title="View full transcript">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/>
            </svg>
            Transcript
          </button>
          <div id="resolve-btn-mount"></div>
        </div>
      </div>

      <!-- Messages -->
      <div class="admin-chat-thread__messages" id="thread-messages" role="log" aria-live="polite">
        ${messages.length === 0
          ? `<div class="admin-chat-thread__empty"><p>Loading messages…</p></div>`
          : messages.map((msg) => ChatBubble.html({
              message:    msg.message,
              senderName: msg.senderName,
              senderRole: msg.senderRole,
              variant:    msg.senderRole === 'admin' ? 'sent' : 'received',
              timestamp:  msg.createdAt,
            })).join('')
        }
      </div>

      <!-- Reply bar -->
      <div class="admin-chat-thread__reply-bar">
        <div id="reply-input-mount" style="flex:1;min-width:0;"></div>
        <div id="reply-send-mount"></div>
      </div>
    `;

    // Scroll to bottom
    const msgsEl = thread.querySelector('#thread-messages');
    if (msgsEl) msgsEl.scrollTop = msgsEl.scrollHeight;

    // Reply input
    this._replyInput = this.addChild(new Input({
      type: 'textarea',
      placeholder: 'Type your reply…',
      name: 'admin_reply',
      rows: 2,
      onEnter: () => this._sendReply(ticket),
    }));
    this._replyInput.mount(thread.querySelector('#reply-input-mount'));

    // Send button
    this._sendBtn = this.addChild(new Button({
      icon: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>`,
      iconOnly: true,
      label: 'Send reply',
      variant: 'primary',
      size: 'md',
      onClick: () => this._sendReply(ticket),
    }));
    this._sendBtn.mount(thread.querySelector('#reply-send-mount'));

    // Resolve button
    if (ticket.status !== 'resolved') {
      const resolveBtn = this.addChild(new Button({
        label: 'Mark resolved',
        variant: 'secondary',
        size: 'sm',
        onClick: () => this._resolveTicket(ticket),
      }));
      resolveBtn.mount(thread.querySelector('#resolve-btn-mount'));
    }

    // Transcript
    const transcriptBtn = thread.querySelector('#view-transcript-btn');
    if (transcriptBtn) {
      this.on(transcriptBtn, 'click', () => this._openTranscript(ticket, messages));
    }
  }

  async _sendReply(ticket) {
    const message = this._replyInput?.getValue()?.trim();
    if (!message || this.state.sending) return;

    this.state.sending = true;
    this._replyInput.setValue('');
    this._sendBtn?.setLoading(true);

    const res = await api.chat.adminReply(ticket.id, message);
    this.state.sending = false;
    this._sendBtn?.setLoading(false);

    if (res.error) { showToast('error', res.error.message); return; }

    // Append bubble
    const msgsEl = document.getElementById('thread-messages');
    if (msgsEl) {
      // Remove empty state if present
      msgsEl.querySelector('.admin-chat-thread__empty')?.remove();

      const bubble = document.createElement('div');
      bubble.innerHTML = ChatBubble.html({
        message,
        senderName: store.currentAdmin?.name || 'Admin',
        senderRole: 'admin',
        variant: 'sent',
        timestamp: new Date().toISOString(),
      });
      msgsEl.appendChild(bubble);
      msgsEl.scrollTop = msgsEl.scrollHeight;
    }

    // Update ticket in queue
    ticket.lastMessage = message;
    ticket.status = 'active';
    this._renderTicketList();
  }

  async _resolveTicket(ticket) {
    const res = await api.chat.adminUpdateTicket(ticket.id, { status: 'resolved' });
    if (res.error) { showToast('error', res.error.message); return; }
    showToast('success', 'Ticket marked as resolved.');
    ticket.status = 'resolved';
    this._loadTickets();
    this._resetThread();
  }

  _resetThread() {
    const thread = document.getElementById('chat-thread');
    if (thread) {
      thread.innerHTML = `
        <div class="admin-chat-thread__empty" id="thread-empty">
          <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" opacity="0.25" aria-hidden="true">
            <path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"/>
          </svg>
          <p>Select a ticket to view the conversation.</p>
        </div>
      `;
    }
  }

  _setupTranscriptModal() {
    this._transcriptModal = this.addChild(new Modal({
      title: 'Session Transcript',
      size: 'md',
      body: '',
      footer: `<button class="afx-btn afx-btn--ghost afx-btn--md" data-modal-close>Close</button>`,
    }));
    this._transcriptModal.mount(document.body, { append: true });
  }

  _openTranscript(ticket, messages) {
    this._transcriptModal.setBody(`
      <div class="admin-transcript">
        <div class="admin-transcript__header">
          <p><strong>Ticket #${ticket.id}</strong> — ${this.esc(ticket.subject)}</p>
          <p style="font-size:var(--font-size-xs);color:var(--color-text-muted);">
            ${this.esc(ticket.userName)} · ${ticket.messageCount} messages · ${Badge.html(ticket.status, Badge.variantFor(ticket.status), 'sm')}
          </p>
        </div>
        <div class="admin-transcript__body">
          ${messages.map((msg) => `
            <div class="admin-transcript__entry">
              <div class="admin-transcript__entry-meta">
                <strong>${this.esc(msg.senderName)}</strong>
                <span>${formatDateTime(msg.createdAt)}</span>
                ${Badge.html(msg.senderRole, msg.senderRole === 'admin' ? 'official' : 'community', 'sm')}
              </div>
              <p class="admin-transcript__entry-msg">${this.esc(msg.message)}</p>
            </div>
          `).join('')}
        </div>
      </div>
    `);
    this._transcriptModal.open();
  }

  _renderTicketSkeletons() {
    return Array.from({ length: 5 }).map(() => `
      <div class="admin-chat-ticket" aria-hidden="true">
        <div style="height:12px;width:60%;background:var(--color-border-light);border-radius:var(--radius-sm);margin-bottom:var(--space-2);"></div>
        <div style="height:10px;width:80%;background:var(--color-border-light);border-radius:var(--radius-sm);margin-bottom:var(--space-2);"></div>
        <div style="height:10px;width:40%;background:var(--color-border-light);border-radius:var(--radius-sm);"></div>
      </div>
    `).join('');
  }
}
