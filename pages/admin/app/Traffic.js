/**
 * AFX Connect Admin — Site Traffic Analytics
 * Route: /admin/traffic
 * Guards: requireAdmin
 */

import { AdminLayout } from '../../../components/layout/BaseLayout.js';
import { StatCard } from '../../../components/base/Card.js';
import { ProgressBar } from '../../../components/base/Forms.js';
import { setPageLoading } from '../../../core/store.js';
import { api } from '../../../api/client.js';
import { formatDate } from '../../../utils/date.js';

export default class TrafficPage extends AdminLayout {
  constructor(props) {
    super({
      title: 'Site Traffic',
      breadcrumbs: [{ label: 'Dashboard', path: '/admin' }, { label: 'Site Traffic' }],
      ...props,
    });
    this._traffic = null;
  }

  getContent() {
    return `<div id="traffic-inner" class="admin-traffic-page"></div>`;
  }

  async onContentReady() {
    setPageLoading(true);
    const res = await api.analytics.getTraffic();
    this._traffic = res.data || {};
    setPageLoading(false);
    this._render();
  }

  _render() {
    const inner = document.getElementById('traffic-inner');
    if (!inner) return;

    const t = this._traffic;
    const daily = t.daily || [];

    // Aggregate totals from daily
    const totalViews    = daily.reduce((s, d) => s + d.pageViews, 0);
    const totalVisitors = daily.reduce((s, d) => s + d.uniqueVisitors, 0);
    const peakDay       = [...daily].sort((a, b) => b.pageViews - a.pageViews)[0];
    const avgDaily      = daily.length ? Math.round(totalViews / daily.length) : 0;

    inner.innerHTML = `
      <div class="afx-page-header">
        <div class="afx-page-header__text">
          <h1 class="afx-page-header__title">Site Traffic</h1>
          <p class="afx-page-header__subtitle">Platform-wide traffic data for the last 7 days.</p>
        </div>
      </div>

      <!-- Summary KPIs -->
      <div class="afx-grid-4" id="traffic-kpi-grid" style="margin-bottom:var(--space-6);"></div>

      <!-- Page views + unique visitors chart -->
      <div class="admin-dash-charts" style="margin-bottom:var(--space-6);">
        <div class="admin-dash-chart-card">
          <div class="admin-dash-chart-card__header">
            <h3 class="admin-dash-chart-card__title">Page Views</h3>
            <span class="admin-dash-chart-card__sub">Last 7 days</span>
          </div>
          <div class="admin-bar-chart" id="views-chart"></div>
        </div>

        <div class="admin-dash-chart-card admin-dash-chart-card--narrow">
          <div class="admin-dash-chart-card__header">
            <h3 class="admin-dash-chart-card__title">Device Split</h3>
            <span class="admin-dash-chart-card__sub">All traffic</span>
          </div>
          <div id="device-breakdown"></div>
        </div>
      </div>

      <!-- Daily breakdown table + Top LGAs -->
      <div class="admin-dash-bottom">
        <div class="admin-dash-card">
          <h3 class="admin-dash-card__title">Daily Breakdown</h3>
          <div id="daily-table"></div>
        </div>
        <div class="admin-dash-card">
          <h3 class="admin-dash-card__title">Top LGAs by Sessions</h3>
          <div id="top-lgas-traffic"></div>
        </div>
      </div>
    `;

    // KPIs
    const kpiGrid = inner.querySelector('#traffic-kpi-grid');
    [
      { label: 'Total Page Views',     value: totalViews.toLocaleString(),    iconColor: 'primary' },
      { label: 'Unique Visitors',      value: totalVisitors.toLocaleString(), iconColor: 'success' },
      { label: 'Avg. Daily Views',     value: avgDaily.toLocaleString(),      iconColor: 'info' },
      { label: 'Peak Day',             value: peakDay ? formatDate(peakDay.date) : '—', iconColor: 'warning' },
    ].forEach((kpi) => {
      const card = this.addChild(new StatCard(kpi));
      const wrap = document.createElement('div');
      kpiGrid.appendChild(wrap);
      card.mount(wrap);
    });

    // Bar chart — page views
    this._renderViewsChart(inner.querySelector('#views-chart'), daily);

    // Device breakdown
    this._renderDevices(inner.querySelector('#device-breakdown'), t.deviceBreakdown || {});

    // Daily table
    this._renderDailyTable(inner.querySelector('#daily-table'), daily);

    // Top LGAs
    this._renderTopLGAs(inner.querySelector('#top-lgas-traffic'), t.topLGAs || []);
  }

  _renderViewsChart(container, daily) {
    if (!container) return;
    const maxViews    = Math.max(...daily.map((d) => d.pageViews), 1);
    const maxVisitors = Math.max(...daily.map((d) => d.uniqueVisitors), 1);

    container.innerHTML = `
      <div class="admin-bar-chart__bars" style="height:180px;">
        ${daily.map((d) => {
          const viewsPct    = Math.round((d.pageViews    / maxViews)    * 100);
          const visitorsPct = Math.round((d.uniqueVisitors / maxViews)  * 100);
          const label = new Date(d.date).toLocaleDateString('en-NG', { weekday: 'short' });
          return `
            <div class="admin-bar-chart__col">
              <span class="admin-bar-chart__value">${(d.pageViews / 1000).toFixed(1)}k</span>
              <div class="admin-bar-chart__bar-wrap" style="position:relative;">
                <div class="admin-bar-chart__bar" style="height:${viewsPct}%;background:var(--color-primary-60);"
                  title="${d.pageViews.toLocaleString()} views · ${d.uniqueVisitors.toLocaleString()} visitors on ${d.date}">
                </div>
                <!-- Visitors overlay -->
                <div style="
                  position:absolute;bottom:0;left:0;right:0;
                  height:${visitorsPct}%;
                  background:var(--color-info);
                  opacity:0.45;
                  border-radius:var(--radius-sm) var(--radius-sm) 0 0;
                  pointer-events:none;
                "></div>
              </div>
              <span class="admin-bar-chart__label">${label}</span>
            </div>
          `;
        }).join('')}
      </div>
      <div style="display:flex;gap:var(--space-4);margin-top:var(--space-3);">
        <div style="display:flex;align-items:center;gap:var(--space-2);">
          <div style="width:12px;height:12px;border-radius:2px;background:var(--color-primary-60);"></div>
          <span style="font-size:var(--font-size-xs);color:var(--color-text-muted);">Page views</span>
        </div>
        <div style="display:flex;align-items:center;gap:var(--space-2);">
          <div style="width:12px;height:12px;border-radius:2px;background:var(--color-info);opacity:0.6;"></div>
          <span style="font-size:var(--font-size-xs);color:var(--color-text-muted);">Unique visitors</span>
        </div>
      </div>
    `;
  }

  _renderDevices(container, breakdown) {
    if (!container) return;
    const devices = [
      { label: 'Mobile',  value: breakdown.mobile  || 0, color: 'var(--color-primary)' },
      { label: 'Desktop', value: breakdown.desktop || 0, color: 'var(--color-info)' },
      { label: 'Tablet',  value: breakdown.tablet  || 0, color: 'var(--color-warning)' },
    ];
    container.innerHTML = `
      <div style="display:flex;flex-direction:column;gap:var(--space-5);padding-top:var(--space-2);">
        ${devices.map((d) => `
          <div>
            <div style="display:flex;justify-content:space-between;margin-bottom:var(--space-2);">
              <span style="font-size:var(--font-size-sm);color:var(--color-text-secondary);font-weight:500;">${d.label}</span>
              <span style="font-size:var(--font-size-sm);font-weight:600;color:var(--color-text);">${d.value}%</span>
            </div>
            <div style="height:8px;background:var(--color-border-light);border-radius:var(--radius-full);overflow:hidden;">
              <div style="height:100%;width:${d.value}%;background:${d.color};border-radius:var(--radius-full);transition:width 0.6s ease;"></div>
            </div>
          </div>
        `).join('')}
      </div>
    `;
  }

  _renderDailyTable(container, daily) {
    if (!container) return;
    container.innerHTML = `
      <div style="overflow-x:auto;">
        <table style="width:100%;border-collapse:collapse;font-size:var(--font-size-sm);">
          <thead>
            <tr style="border-bottom:1px solid var(--color-border);">
              <th style="padding:var(--space-2) var(--space-3);text-align:left;color:var(--color-text-muted);font-size:var(--font-size-xs);text-transform:uppercase;letter-spacing:0.05em;font-weight:600;">Date</th>
              <th style="padding:var(--space-2) var(--space-3);text-align:right;color:var(--color-text-muted);font-size:var(--font-size-xs);text-transform:uppercase;letter-spacing:0.05em;font-weight:600;">Page Views</th>
              <th style="padding:var(--space-2) var(--space-3);text-align:right;color:var(--color-text-muted);font-size:var(--font-size-xs);text-transform:uppercase;letter-spacing:0.05em;font-weight:600;">Unique Visitors</th>
            </tr>
          </thead>
          <tbody>
            ${[...daily].reverse().map((d) => `
              <tr style="border-bottom:1px solid var(--color-border-light);">
                <td style="padding:var(--space-3);color:var(--color-text);">${formatDate(d.date)}</td>
                <td style="padding:var(--space-3);text-align:right;color:var(--color-text);font-weight:500;">${d.pageViews.toLocaleString()}</td>
                <td style="padding:var(--space-3);text-align:right;color:var(--color-text-secondary);">${d.uniqueVisitors.toLocaleString()}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;
  }

  _renderTopLGAs(container, lgas) {
    if (!container) return;
    const max = Math.max(...lgas.map((l) => l.sessions), 1);
    container.innerHTML = lgas.map((lga, i) => `
      <div class="admin-lga-row">
        <span class="admin-lga-row__rank">${i + 1}</span>
        <div class="admin-lga-row__info">
          <span class="admin-lga-row__name">${this.esc(lga.lgaName)}</span>
          <div class="admin-lga-row__bar-wrap">
            <div class="admin-lga-row__bar" style="width:${Math.round((lga.sessions / max) * 100)}%"></div>
          </div>
        </div>
        <span class="admin-lga-row__val">${lga.sessions.toLocaleString()} sessions</span>
      </div>
    `).join('');
  }
}
