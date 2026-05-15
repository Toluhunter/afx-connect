/**
 * AFX Connect Admin — Dashboard Overview
 * Route: /admin
 * Guards: requireAdmin
 */

import { AdminLayout } from '../../../components/layout/BaseLayout.js';
import { StatCard } from '../../../components/base/Card.js';
import { Badge } from '../../../components/base/Badge.js';
import { store, setPageLoading } from '../../../core/store.js';
import { api } from '../../../api/client.js';
import { timeAgo } from '../../../utils/date.js';

// ── Stat icons ─────────────────────────────────────────────────────────────
const USERS_ICON = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75"/></svg>`;
const NEWS_ICON = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 22h16a2 2 0 002-2V4a2 2 0 00-2-2H8a2 2 0 00-2 2v16a2 2 0 01-2 2zm0 0a2 2 0 01-2-2v-9c0-1.1.9-2 2-2h2"/></svg>`;
const TICKET_ICON = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"/></svg>`;
const ACTIVITY_ICON = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>`;

export default class DashboardPage extends AdminLayout {
  static styles = '/pages/admin/app/Dashboard.css';
  constructor(props) {
    super({ title: 'Dashboard', ...props });
    this._metrics = null;
    this._traffic = null;
  }

  getContent() {
    return `<div id="dash-inner" class="admin-dashboard"></div>`;
  }

  async onContentReady() {
    setPageLoading(true);
    const [metricsRes, trafficRes] = await Promise.all([
      api.analytics.getMetrics(),
      api.analytics.getTraffic(),
    ]);
    this._metrics = metricsRes.data || {};
    this._traffic = trafficRes.data || {};
    setPageLoading(false);
    this._render();
  }

  _render() {
    const inner = document.getElementById('dash-inner');
    if (!inner) return;

    const m = this._metrics;
    const admin = store.currentAdmin;

    inner.innerHTML = `
      <!-- Greeting -->
      <div class="admin-dash-greeting">
        <div>
          <h2 class="admin-dash-greeting__title">
            Good ${this._greeting()}, ${this.esc(admin?.name?.split(' ')[0] || 'Admin')}
          </h2>
          <p class="admin-dash-greeting__sub">
            Here's what's happening across the platform today.
          </p>
        </div>
        <span class="admin-dash-greeting__date">${new Date().toLocaleDateString('en-NG', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</span>
      </div>

      <!-- Stat cards -->
      <div class="afx-grid-4" id="stats-grid"></div>

      <!-- Charts row -->
      <div class="admin-dash-charts">
        <div class="admin-dash-chart-card" id="traffic-chart-wrap">
          <div class="admin-dash-chart-card__header">
            <h3 class="admin-dash-chart-card__title">Weekly Page Views</h3>
            <span class="admin-dash-chart-card__sub">Last 7 days</span>
          </div>
          <div class="admin-bar-chart" id="traffic-chart" aria-label="Weekly page views bar chart"></div>
        </div>

        <div class="admin-dash-chart-card admin-dash-chart-card--narrow">
          <div class="admin-dash-chart-card__header">
            <h3 class="admin-dash-chart-card__title">Device Breakdown</h3>
            <span class="admin-dash-chart-card__sub">All traffic</span>
          </div>
          <div class="admin-device-list" id="device-chart"></div>
        </div>
      </div>

      <!-- Bottom row: top LGAs + recent tickets -->
      <div class="admin-dash-bottom">
        <div class="admin-dash-card" id="top-lgas-wrap">
          <h3 class="admin-dash-card__title">Top LGAs by Sessions</h3>
          <div id="top-lgas"></div>
        </div>
        <div class="admin-dash-card" id="recent-tickets-wrap">
          <h3 class="admin-dash-card__title">Recent Support Tickets</h3>
          <div id="recent-tickets"></div>
        </div>
      </div>
    `;

    // Mount stat cards
    const statsGrid = inner.querySelector('#stats-grid');
    const stats = [
      {
        label: 'Total Users',
        value: (m.totalUsers || 0).toLocaleString(),
        icon: USERS_ICON,
        iconColor: 'primary',
        trend: { direction: 'up', value: `+${m.newUsersThisWeek || 0}`, label: 'this week' },
      },
      {
        label: 'Active Today',
        value: (m.activeUsersToday || 0).toLocaleString(),
        icon: ACTIVITY_ICON,
        iconColor: 'success',
        trend: null,
      },
      {
        label: 'Content Published',
        value: ((m.totalNewsPublished || 0) + (m.totalReelsPublished || 0)).toLocaleString(),
        icon: NEWS_ICON,
        iconColor: 'info',
        trend: null,
      },
      {
        label: 'Open Tickets',
        value: (m.openTickets || 0).toLocaleString(),
        icon: TICKET_ICON,
        iconColor: m.openTickets > 50 ? 'error' : 'warning',
        trend: null,
      },
    ];

    stats.forEach((s) => {
      const card = this.addChild(new StatCard(s));
      const wrap = document.createElement('div');
      statsGrid.appendChild(wrap);
      card.mount(wrap);
    });

    // Traffic bar chart
    this._renderBarChart(
      inner.querySelector('#traffic-chart'),
      this._traffic.daily || []
    );

    // Device breakdown
    this._renderDeviceBreakdown(
      inner.querySelector('#device-chart'),
      this._traffic.deviceBreakdown || {}
    );

    // Top LGAs
    this._renderTopLGAs(inner.querySelector('#top-lgas'));

    // Recent tickets
    this._renderRecentTickets(inner.querySelector('#recent-tickets'));
  }

  _renderBarChart(container, daily) {
    if (!container || !daily.length) return;

    const max = Math.max(...daily.map((d) => d.pageViews));

    container.innerHTML = `
      <div class="admin-bar-chart__bars">
        ${daily.map((d) => {
      const pct = Math.round((d.pageViews / max) * 100);
      const label = new Date(d.date).toLocaleDateString('en-NG', { weekday: 'short' });
      return `
            <div class="admin-bar-chart__col">
              <span class="admin-bar-chart__value">${(d.pageViews / 1000).toFixed(1)}k</span>
              <div class="admin-bar-chart__bar-wrap">
                <div
                  class="admin-bar-chart__bar"
                  style="height:${pct}%"
                  role="presentation"
                  title="${d.pageViews.toLocaleString()} views on ${d.date}"
                ></div>
              </div>
              <span class="admin-bar-chart__label">${label}</span>
            </div>
          `;
    }).join('')}
      </div>
    `;
  }

  _renderDeviceBreakdown(container, breakdown) {
    if (!container) return;
    const devices = [
      { label: 'Mobile', value: breakdown.mobile || 0, color: 'var(--color-primary)' },
      { label: 'Desktop', value: breakdown.desktop || 0, color: 'var(--color-info)' },
      { label: 'Tablet', value: breakdown.tablet || 0, color: 'var(--color-warning)' },
    ];

    container.innerHTML = devices.map((d) => `
      <div class="admin-device-item">
        <div class="admin-device-item__top">
          <span class="admin-device-item__label">${d.label}</span>
          <span class="admin-device-item__pct">${d.value}%</span>
        </div>
        <div class="admin-device-item__track">
          <div class="admin-device-item__fill" style="width:${d.value}%;background:${d.color}"></div>
        </div>
      </div>
    `).join('');
  }

  _renderTopLGAs(container) {
    if (!container) return;
    const lgas = this._traffic.topLGAs || [];
    const max = Math.max(...lgas.map((l) => l.sessions));

    container.innerHTML = lgas.map((lga, i) => `
      <div class="admin-lga-row">
        <span class="admin-lga-row__rank">${i + 1}</span>
        <div class="admin-lga-row__info">
          <span class="admin-lga-row__name">${this.esc(lga.lgaName)}</span>
          <div class="admin-lga-row__bar-wrap">
            <div class="admin-lga-row__bar" style="width:${Math.round((lga.sessions / max) * 100)}%"></div>
          </div>
        </div>
        <span class="admin-lga-row__val">${lga.sessions.toLocaleString()}</span>
      </div>
    `).join('');
  }

  async _renderRecentTickets(container) {
    if (!container) return;
    const res = await api.chat.adminListTickets({ perPage: 5 });
    const tickets = res.data || [];

    if (!tickets.length) {
      container.innerHTML = `<p class="admin-empty-hint">No open tickets.</p>`;
      return;
    }

    container.innerHTML = tickets.map((t) => `
      <a href="/admin/chat" class="admin-ticket-row">
        <div class="admin-ticket-row__info">
          <p class="admin-ticket-row__subject">${this.esc(t.subject)}</p>
          <p class="admin-ticket-row__meta">${this.esc(t.userName)} · ${timeAgo(t.updatedAt)}</p>
        </div>
        ${Badge.html(t.status, Badge.variantFor(t.status), 'sm')}
      </a>
    `).join('');
  }

  _greeting() {
    const h = new Date().getHours();
    if (h < 12) return 'morning';
    if (h < 17) return 'afternoon';
    return 'evening';
  }
}