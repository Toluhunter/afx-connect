/**
 * AFX Connect Admin — Governance Analytics
 * Route: /admin/analytics
 * Guards: requireAdmin
 */

import { AdminLayout } from '../../../components/layout/BaseLayout.js';
import { StatCard } from '../../../components/base/Card.js';
import { ProgressBar } from '../../../components/base/Forms.js';
import { store, setPageLoading } from '../../../core/store.js';
import { api } from '../../../api/client.js';

export default class AnalyticsPage extends AdminLayout {
  static styles = '/pages/admin/app/AdminShared.css';
  constructor(props) {
    super({
      title: 'Governance Analytics',
      breadcrumbs: [{ label: 'Dashboard', path: '/admin' }, { label: 'Analytics' }],
      ...props,
    });
    this._metrics  = null;
    this._heatmap  = null;
    this._traffic  = null;
  }

  getContent() {
    return `<div id="analytics-inner" class="admin-analytics-page"></div>`;
  }

  async onContentReady() {
    setPageLoading(true);
    const [metricsRes, heatmapRes, trafficRes] = await Promise.all([
      api.analytics.getMetrics(),
      api.analytics.getEngagementHeatmap(),
      api.analytics.getTraffic(),
    ]);
    this._metrics = metricsRes.data || {};
    this._heatmap = heatmapRes.data || [];
    this._traffic = trafficRes.data || {};
    setPageLoading(false);
    this._render();
  }

  _render() {
    const inner = document.getElementById('analytics-inner');
    if (!inner) return;

    const m = this._metrics;

    inner.innerHTML = `
      <div class="afx-page-header">
        <div class="afx-page-header__text">
          <h1 class="afx-page-header__title">Governance Analytics</h1>
          <p class="afx-page-header__subtitle">Platform-wide engagement and performance metrics.</p>
        </div>
      </div>

      <!-- KPI row -->
      <div class="admin-analytics-grid" id="kpi-grid"></div>

      <!-- Charts row -->
      <div class="admin-analytics-chart-row">

        <!-- Content performance -->
        <div class="admin-dash-chart-card">
          <div class="admin-dash-chart-card__header">
            <h3 class="admin-dash-chart-card__title">Content Performance</h3>
            <span class="admin-dash-chart-card__sub">Published items</span>
          </div>
          <div id="content-bars"></div>
        </div>

        <!-- Ticket resolution -->
        <div class="admin-dash-chart-card">
          <div class="admin-dash-chart-card__header">
            <h3 class="admin-dash-chart-card__title">Support Resolution</h3>
            <span class="admin-dash-chart-card__sub">Ticket outcomes</span>
          </div>
          <div id="ticket-stats" style="display:flex;flex-direction:column;gap:var(--space-5);padding-top:var(--space-2);"></div>
        </div>

      </div>

      <!-- LGA Engagement Heatmap -->
      <div class="admin-dash-chart-card" style="margin-bottom:var(--space-6);">
        <div class="admin-dash-chart-card__header">
          <h3 class="admin-dash-chart-card__title">LGA Engagement Heatmap</h3>
          <span class="admin-dash-chart-card__sub">Sessions per LGA per day (last 7 days)</span>
        </div>
        <div id="heatmap-chart" class="admin-heatmap-wrap"></div>
      </div>

      <!-- User growth -->
      <div class="admin-dash-chart-card">
        <div class="admin-dash-chart-card__header">
          <h3 class="admin-dash-chart-card__title">Weekly Traffic</h3>
          <span class="admin-dash-chart-card__sub">Page views over the last 7 days</span>
        </div>
        <div class="admin-bar-chart" id="traffic-chart"></div>
      </div>
    `;

    // KPI stat cards
    const kpiGrid = inner.querySelector('#kpi-grid');
    const kpis = [
      { label: 'Total Users',        value: (m.totalUsers || 0).toLocaleString(),         iconColor: 'primary' },
      { label: 'New Users (week)',    value: `+${(m.newUsersThisWeek || 0).toLocaleString()}`, iconColor: 'success' },
      { label: 'News Published',     value: (m.totalNewsPublished || 0).toLocaleString(), iconColor: 'info' },
      { label: 'Reels Published',    value: (m.totalReelsPublished || 0).toLocaleString(), iconColor: 'info' },
      { label: 'Total Tickets',      value: (m.totalChatTickets || 0).toLocaleString(),   iconColor: 'warning' },
      { label: 'Avg Resolution Time',value: `${m.avgTicketResolutionHours || 0}h`,        iconColor: 'success' },
    ];

    kpis.forEach((kpi) => {
      const card = this.addChild(new StatCard(kpi));
      const wrap = document.createElement('div');
      kpiGrid.appendChild(wrap);
      card.mount(wrap);
    });

    // Content performance bars
    this._renderContentBars(inner.querySelector('#content-bars'), m);

    // Ticket stats
    this._renderTicketStats(inner.querySelector('#ticket-stats'), m);

    // Heatmap
    this._renderHeatmap(inner.querySelector('#heatmap-chart'));

    // Traffic chart
    this._renderTrafficChart(inner.querySelector('#traffic-chart'));
  }

  _renderContentBars(container, m) {
    if (!container) return;
    const items = [
      { label: 'News Headlines', value: m.totalNewsPublished || 0, max: 500, color: 'primary' },
      { label: 'Reels',          value: m.totalReelsPublished || 0, max: 200, color: 'info' },
      { label: 'Active Adverts', value: m.activeAdverts || 0, max: 20, color: 'warning' },
    ];
    container.innerHTML = '';
    items.forEach((item) => {
      const wrap = document.createElement('div');
      wrap.innerHTML = ProgressBar.html({
        label: item.label,
        value: item.value,
        max:   item.max,
        showPercent: false,
        color: item.color,
        size: 'md',
      });
      // Append the value text manually
      const header = wrap.querySelector('.afx-progress__header');
      if (header) {
        const val = document.createElement('span');
        val.className = 'afx-progress__pct';
        val.textContent = item.value.toLocaleString();
        header.appendChild(val);
      }
      container.appendChild(wrap);
    });
  }

  _renderTicketStats(container, m) {
    if (!container) return;
    const total    = m.totalChatTickets || 1;
    const resolved = m.resolvedTickets || 0;
    const open     = m.openTickets || 0;
    const resRate  = Math.round((resolved / total) * 100);

    container.innerHTML = `
      <div>
        ${ProgressBar.html({ label: 'Resolution rate', value: resRate, showPercent: true, color: 'success', size: 'lg' })}
      </div>
      <div class="admin-stat-chips">
        <div class="admin-stat-chip">
          <span class="admin-stat-chip__val">${total.toLocaleString()}</span>
          <span class="admin-stat-chip__label">Total tickets</span>
        </div>
        <div class="admin-stat-chip">
          <span class="admin-stat-chip__val" style="color:var(--color-success)">${resolved.toLocaleString()}</span>
          <span class="admin-stat-chip__label">Resolved</span>
        </div>
        <div class="admin-stat-chip">
          <span class="admin-stat-chip__val" style="color:var(--color-warning)">${open.toLocaleString()}</span>
          <span class="admin-stat-chip__label">Open</span>
        </div>
        <div class="admin-stat-chip">
          <span class="admin-stat-chip__val">${m.avgTicketResolutionHours || 0}h</span>
          <span class="admin-stat-chip__label">Avg. resolution</span>
        </div>
      </div>
    `;
  }

  _renderHeatmap(container) {
    if (!container || !this._heatmap?.length) return;

    const allValues = this._heatmap.flatMap((row) => row.values.map((v) => v.score));
    const max = Math.max(...allValues, 1);
    const days = this._heatmap[0]?.values?.map((v) =>
      new Date(v.date).toLocaleDateString('en-NG', { weekday: 'short' })
    ) || [];

    container.innerHTML = `
      <!-- Day labels -->
      <div class="admin-heatmap-row" style="margin-bottom:var(--space-1);">
        <span class="admin-heatmap-label"></span>
        <div class="admin-heatmap-cells">
          ${days.map((d) => `
            <span style="width:28px;height:16px;font-size:10px;color:var(--color-text-muted);text-align:center;display:flex;align-items:center;justify-content:center;">
              ${d}
            </span>
          `).join('')}
        </div>
      </div>

      <!-- LGA rows -->
      ${this._heatmap.map((lga) => `
        <div class="admin-heatmap-row">
          <span class="admin-heatmap-label" title="${this.esc(lga.lgaName)}">${this.esc(lga.lgaName)}</span>
          <div class="admin-heatmap-cells">
            ${lga.values.map((v) => {
              const intensity = v.score / max;
              const alpha = Math.round(intensity * 100);
              const bg = `rgba(6,137,39,${(intensity * 0.85 + 0.05).toFixed(2)})`;
              return `
                <div
                  class="admin-heatmap-cell"
                  style="background:${bg}"
                  title="${this.esc(lga.lgaName)}: ${v.score.toLocaleString()} sessions on ${v.date}"
                  aria-label="${this.esc(lga.lgaName)} ${v.date}: ${v.score} sessions"
                ></div>
              `;
            }).join('')}
          </div>
        </div>
      `).join('')}

      <!-- Legend -->
      <div style="display:flex;align-items:center;gap:var(--space-2);margin-top:var(--space-3);justify-content:flex-end;">
        <span style="font-size:10px;color:var(--color-text-muted)">Low</span>
        ${[0.1, 0.3, 0.5, 0.7, 0.9].map((i) => `
          <div style="width:16px;height:16px;border-radius:3px;background:rgba(6,137,39,${i.toFixed(2)})"></div>
        `).join('')}
        <span style="font-size:10px;color:var(--color-text-muted)">High</span>
      </div>
    `;
  }

  _renderTrafficChart(container) {
    if (!container) return;
    const daily = this._traffic.daily || [];
    const max   = Math.max(...daily.map((d) => d.pageViews), 1);

    container.innerHTML = `
      <div class="admin-bar-chart__bars">
        ${daily.map((d) => {
          const pct   = Math.round((d.pageViews / max) * 100);
          const label = new Date(d.date).toLocaleDateString('en-NG', { weekday: 'short' });
          return `
            <div class="admin-bar-chart__col">
              <span class="admin-bar-chart__value">${(d.pageViews / 1000).toFixed(1)}k</span>
              <div class="admin-bar-chart__bar-wrap">
                <div class="admin-bar-chart__bar" style="height:${pct}%"
                  title="${d.pageViews.toLocaleString()} views"></div>
              </div>
              <span class="admin-bar-chart__label">${label}</span>
            </div>
          `;
        }).join('')}
      </div>
    `;
  }
}
