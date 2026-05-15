/**
 * AFX Connect — Landing Page
 * ============================================================
 * Public-facing. Shown at / for unauthenticated visitors.
 * redirectIfAuthenticated guard sends logged-in users to /home.
 */

import { Component } from '../../../core/component.js';
import { router } from '../../../core/router.js';

export default class LandingPage extends Component {
  static styles = '/pages/web/auth/Landing.css';
  render() {
    return `
      <div class="landing">

        <!-- Nav -->
        <nav class="landing__nav" role="navigation" aria-label="Main">
          <div class="landing__nav-inner">
            <div class="landing__nav-brand">
              <div class="landing__nav-logo" aria-hidden="true">
                <svg width="32" height="32" viewBox="0 0 32 32" fill="none">
                  <rect width="32" height="32" rx="8" fill="#068927"/>
                  <path d="M8 20l6-8 4 5 3-4 5 7" stroke="white" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
                </svg>
              </div>
              <span class="landing__nav-name">AFX Connect</span>
            </div>
            <div class="landing__nav-actions">
              <a href="/login"  class="afx-btn afx-btn--ghost  afx-btn--md">Log in</a>
              <a href="/signup" class="afx-btn afx-btn--primary afx-btn--md">Get started</a>
            </div>
          </div>
        </nav>

        <!-- Hero -->
        <section class="landing__hero" aria-labelledby="hero-heading">
          <div class="landing__hero-inner">

            <div class="landing__hero-content">
              <div class="landing__hero-badge">
                <span class="afx-badge afx-badge--official afx-badge--sm">🇳🇬 Made for Nigerian citizens</span>
              </div>

              <h1 class="landing__hero-heading" id="hero-heading">
                Your Local Government,<br />
                <span class="landing__hero-heading--accent">Connected.</span>
              </h1>

              <p class="landing__hero-subtext">
                AFX Connect bridges the gap between citizens and their Local Government Areas.
                Stay informed, raise concerns, and participate in your community — all in one place.
              </p>

              <div class="landing__hero-ctas">
                <a href="/signup" class="afx-btn afx-btn--primary afx-btn--lg">
                  Create free account
                </a>
                <a href="/login" class="afx-btn afx-btn--secondary afx-btn--lg">
                  Sign in
                </a>
              </div>

              <div class="landing__hero-stats">
                <div class="landing__stat">
                  <span class="landing__stat-value">20</span>
                  <span class="landing__stat-label">Lagos LGAs</span>
                </div>
                <div class="landing__stat-divider" aria-hidden="true"></div>
                <div class="landing__stat">
                  <span class="landing__stat-value">84K+</span>
                  <span class="landing__stat-label">Registered citizens</span>
                </div>
                <div class="landing__stat-divider" aria-hidden="true"></div>
                <div class="landing__stat">
                  <span class="landing__stat-value">4.7K+</span>
                  <span class="landing__stat-label">Issues resolved</span>
                </div>
              </div>
            </div>

            <!-- Hero visual -->
            <div class="landing__hero-visual" aria-hidden="true">
              <div class="landing__hero-phone">
                <div class="landing__phone-screen">
                  <!-- Simulated app UI -->
                  <div class="landing__phone-topbar">
                    <div class="landing__phone-dot"></div>
                    <div class="landing__phone-pill"></div>
                    <div class="landing__phone-dot"></div>
                  </div>
                  <div class="landing__phone-content">
                    <div class="landing__phone-card landing__phone-card--news">
                      <div class="landing__phone-card-label">📰 Official News</div>
                      <div class="landing__phone-card-title">Ikeja LGA Launches Free Healthcare Initiative</div>
                      <div class="landing__phone-card-meta">2 hours ago · 4.8K views</div>
                    </div>
                    <div class="landing__phone-card landing__phone-card--alert">
                      <div class="landing__phone-card-label">🔔 Notification</div>
                      <div class="landing__phone-card-title">Your road repair ticket has been resolved.</div>
                    </div>
                    <div class="landing__phone-card landing__phone-card--trending">
                      <div class="landing__phone-card-label">🔥 Trending</div>
                      <div class="landing__phone-card-title">Governor Visits Ikeja LGA Secretariat</div>
                    </div>
                  </div>
                </div>
              </div>
              <!-- Glow -->
              <div class="landing__hero-glow" aria-hidden="true"></div>
            </div>

          </div>
        </section>

        <!-- Features -->
        <section class="landing__features" aria-labelledby="features-heading">
          <div class="landing__section-inner">
            <h2 class="landing__section-heading" id="features-heading">Everything you need to stay connected</h2>
            <p class="landing__section-sub">Built specifically for Nigerian Local Government Areas — not a generic platform.</p>

            <div class="landing__features-grid">
              ${[
        { icon: '📰', title: 'Official News', desc: 'Verified news and announcements directly from your LGA — no misinformation.' },
        { icon: '🎬', title: 'Reels & Videos', desc: 'Short-form video updates from LGA officials. See what\'s happening, not just read about it.' },
        { icon: '💬', title: 'Community Chat', desc: 'Raise concerns, ask questions, and get direct responses from LGA support staff.' },
        { icon: '🔔', title: 'Smart Notifications', desc: 'Get notified about events, official announcements, and security advisories for your LGA.' },
        { icon: '📊', title: 'Governance Insights', desc: 'See how your LGA is performing — budgets, project status, and community engagement.' },
        { icon: '🗺️', title: 'LGA-Specific', desc: 'Every piece of content is targeted to your Local Government Area. No noise.' },
      ].map((f) => `
                <div class="landing__feature-card">
                  <div class="landing__feature-icon" aria-hidden="true">${f.icon}</div>
                  <h3 class="landing__feature-title">${f.title}</h3>
                  <p class="landing__feature-desc">${f.desc}</p>
                </div>
              `).join('')}
            </div>
          </div>
        </section>

        <!-- CTA Banner -->
        <section class="landing__cta-section" aria-labelledby="cta-heading">
          <div class="landing__section-inner landing__cta-inner">
            <div class="landing__cta-text">
              <h2 class="landing__cta-heading" id="cta-heading">Ready to connect with your community?</h2>
              <p class="landing__cta-sub">Join thousands of Lagos residents already using AFX Connect.</p>
            </div>
            <a href="/signup" class="afx-btn afx-btn--primary afx-btn--lg">
              Create your free account
            </a>
          </div>
        </section>

        <!-- Footer -->
        <footer class="landing__footer" role="contentinfo">
          <div class="landing__footer-inner">
            <div class="landing__footer-brand">
              <svg width="24" height="24" viewBox="0 0 32 32" fill="none" aria-hidden="true">
                <rect width="32" height="32" rx="8" fill="#068927"/>
                <path d="M8 20l6-8 4 5 3-4 5 7" stroke="white" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
              </svg>
              <span>AFX Connect</span>
            </div>
            <p class="landing__footer-copy">© 2025 AFX Connect. A civic technology platform for Nigerian LGAs.</p>
            <div class="landing__footer-links">
              <a href="#" data-external>Privacy Policy</a>
              <a href="#" data-external>Terms of Use</a>
              <a href="#" data-external>Contact</a>
            </div>
          </div>
        </footer>

      </div>
    `;
  }

  afterMount() {
    // Smooth scroll for any anchor links
    this.delegate('a[href^="#"]', 'click', (e, link) => {
      e.preventDefault();
      const target = document.querySelector(link.getAttribute('href'));
      target?.scrollIntoView({ behavior: 'smooth' });
    });
  }
}