/**
 * AFX Connect — Community Chat Page
 * Route: /chat
 * Guards: requireAuth + requireCitizen
 * ============================================================
 * Citizens can open support tickets and chat with LGA staff.
 * Shows an empty state with a prompt to start the first message,
 * then renders the full chat thread optimistically.
 */

import { WebLayout } from '../../../components/layout/BaseLayout.js';
import { Input } from '../../../components/base/Input.js';
import { Button } from '../../../components/base/Button.js';
import { ChatBubble } from '../../../components/base/Forms.js';
import { store, showToast } from '../../../core/store.js';
import { api } from '../../../api/client.js';
import { timeAgo, friendlyDate } from '../../../utils/date.js';

export default class ChatPage extends WebLayout {
  static styles = '/pages/web/app/AppPages2.css';
  static dependencies = ['/components/base/Forms.css'];
  constructor(props) {
    super({ title: 'Community Chat', ...props });
    this.state = {
      messages: [],
      ticketId: null,
      loading: true,
      sending: false,
    };
    this._chatInput = null;
  }

  getContent() {
    return `
      <div class="chat-page">
        <div class="afx-page-header">
          <div class="afx-page-header__text">
            <h1 class="afx-page-header__title">Community Chat</h1>
            <p class="afx-page-header__subtitle">
              Report issues, ask questions, and get direct responses from
              ${this.esc(store.currentLGA?.name || 'your LGA')} support.
            </p>
          </div>
        </div>

        <div class="chat-container">
          <!-- Messages area -->
          <div
            class="chat-messages"
            id="chat-messages"
            role="log"
            aria-live="polite"
            aria-label="Chat messages"
          >
            <div class="chat-messages__empty" id="chat-empty">
              <div class="chat-messages__empty-icon" aria-hidden="true">
                <svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" opacity="0.25">
                  <path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"/>
                </svg>
              </div>
              <p class="chat-messages__empty-title">Start a conversation</p>
              <p class="chat-messages__empty-sub">
                Send a message below — our support team typically responds within 6 hours.
              </p>
            </div>
          </div>

          <!-- Input bar -->
          <div class="chat-input-bar">
            <div id="chat-input-mount" class="chat-input-wrap"></div>
            <div id="chat-send-mount"></div>
          </div>
        </div>
      </div>
    `;
  }

  async afterMount() {
    super.afterMount();
    this._mountInputs();
  }

  _mountInputs() {
    const inputMount = this.getContentEl()?.querySelector('#chat-input-mount');
    const sendMount  = this.getContentEl()?.querySelector('#chat-send-mount');

    if (inputMount) {
      this._chatInput = this.addChild(new Input({
        type: 'textarea',
        placeholder: 'Type your message…',
        name: 'chat_message',
        rows: 2,
        onEnter: () => this._handleSend(),
      }));
      this._chatInput.mount(inputMount);
    }

    if (sendMount) {
      this._sendBtn = this.addChild(new Button({
        icon: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>`,
        iconOnly: true,
        label: 'Send message',
        variant: 'primary',
        size: 'md',
        onClick: () => this._handleSend(),
      }));
      this._sendBtn.mount(sendMount);
    }
  }

  async _handleSend() {
    const message = this._chatInput?.getValue()?.trim();
    if (!message || this.state.sending) return;

    this.state.sending = true;
    this._chatInput.setValue('');
    this._sendBtn?.setLoading(true);

    // Remove empty state
    const emptyEl = this.getContentEl()?.querySelector('#chat-empty');
    emptyEl?.remove();

    const user = store.currentUser;
    const messagesEl = this.getContentEl()?.querySelector('#chat-messages');

    // Optimistic render — sent bubble
    this._appendBubble(messagesEl, {
      message,
      senderName: user?.name || 'You',
      senderRole: 'citizen',
      variant: 'sent',
      timestamp: new Date().toISOString(),
    });

    // API call
    const res = await api.chat.sendMessage({
      subject: message.slice(0, 60),
      message,
    });

    this._sendBtn?.setLoading(false);
    this.state.sending = false;

    if (res.error) {
      showToast('error', 'Message failed to send. Please try again.');
      return;
    }

    this.state.ticketId = res.data?.id;

    // Simulate auto-acknowledgement reply
    setTimeout(() => {
      this._appendBubble(messagesEl, {
        message: `Thank you for reaching out to ${store.currentLGA?.name || 'your LGA'} support. A team member will respond to your message shortly. Your ticket has been logged.`,
        senderName: 'AFX Support',
        senderRole: 'admin',
        variant: 'received',
        timestamp: new Date().toISOString(),
      });
    }, 1200);
  }

  _appendBubble(container, opts) {
    if (!container) return;
    const el = document.createElement('div');
    el.innerHTML = ChatBubble.html(opts);
    container.appendChild(el);
    container.scrollTo({ top: container.scrollHeight, behavior: 'smooth' });
  }
}
