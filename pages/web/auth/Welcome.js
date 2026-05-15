/**
 * AFX Connect — Welcome / Onboarding Page
 * Route: /welcome
 * ============================================================
 * Shown once after a new user selects their LGA.
 * Gives a brief tour of the platform features before
 * redirecting to /home.
 * Guards: requireAuth + requireCitizen
 */

import { Component } from '../../../core/component.js';
import { Button } from '../../../components/base/Button.js';
import { store } from '../../../core/store.js';
import { router } from '../../../core/router.js';

const FEATURES = [
  {
    icon: `<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 22h16a2 2 0 002-2V4a2 2 0 00-2-2H8a2 2 0 00-2 2v16a2 2 0 01-2 2zm0 0a2 2 0 01-2-2v-9c0-1.1.9-2 2-2h2"/><path d="M18 14h-8M15 18h-5M10 6h8v4h-8V6z"/></svg>`,
    title: 'Official News',
    desc: 'Get verified news and announcements from your LGA — no rumours.',
  },
  {
    icon: `<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polygon points="23 7 16 12 23 17 23 7"/><rect x="1" y="5" width="15" height="14" rx="2"/></svg>`,
    title: 'Reels',
    desc: 'Watch short video updates from LGA officials. See, not just read.',
  },
  {
    icon: `<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"/></svg>`,
    title: 'Community Chat',
    desc: 'Report issues, ask questions, get real responses from your LGA.',
  },
  {
    icon: `<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 01-3.46 0"/></svg>`,
    title: 'Notifications',
    desc: 'Stay on top of events, security alerts, and official updates.',
  },
];

export default class WelcomePage extends Component {
  static styles = '/pages/web/auth/Welcome.css';
  
  constructor(props) {
    super(props);
    this.state = { step: 0 };
  }

  render() {
    const user = store.currentUser;
    const lga  = store.currentLGA;
    const { step } = this.state;
    const isLastStep = step === FEATURES.length;

    return `
      <div class="welcome-shell">
        <div class="welcome-card">

          <!-- Progress dots -->
          <div class="welcome-dots" role="tablist" aria-label="Onboarding progress">
            ${Array.from({ length: FEATURES.length + 1 }).map((_, i) => `
              <span
                class="welcome-dot ${i === step ? 'welcome-dot--active' : i < step ? 'welcome-dot--done' : ''}"
                role="tab"
                aria-selected="${i === step}"
                aria-label="Step ${i + 1}"
              ></span>
            `).join('')}
          </div>

          <!-- Step content -->
          <div class="welcome-step" aria-live="polite">
            ${isLastStep
              ? this._renderFinalStep(user, lga)
              : this._renderFeatureStep(FEATURES[step], step)
            }
          </div>

          <!-- Navigation -->
          <div class="welcome-nav">
            ${step > 0
              ? `<button class="afx-btn afx-btn--ghost afx-btn--md" data-prev>Back</button>`
              : `<div></div>`
            }
            <div id="next-btn-mount"></div>
          </div>

          <!-- Skip -->
          ${!isLastStep
            ? `<button class="welcome-skip" data-skip>Skip tour</button>`
            : ''
          }

        </div>
      </div>
    `;
  }

  _renderFeatureStep(feature, index) {
    return `
      <div class="welcome-feature">
        <div class="welcome-feature__icon" aria-hidden="true">
          ${feature.icon}
        </div>
        <div class="welcome-feature__count">
          ${index + 1} of ${FEATURES.length}
        </div>
        <h2 class="welcome-feature__title">${this.esc(feature.title)}</h2>
        <p class="welcome-feature__desc">${this.esc(feature.desc)}</p>
      </div>
    `;
  }

  _renderFinalStep(user, lga) {
    const name = user?.name?.split(' ')[0] || 'there';
    return `
      <div class="welcome-final">
        <div class="welcome-final__icon" aria-hidden="true">
          <svg width="72" height="72" viewBox="0 0 72 72" fill="none">
            <circle cx="36" cy="36" r="36" fill="#06892726"/>
            <circle cx="36" cy="36" r="26" fill="#06892740"/>
            <text x="36" y="44" text-anchor="middle" font-size="28">🎉</text>
          </svg>
        </div>
        <h2 class="welcome-final__title">You're all set, ${this.esc(name)}!</h2>
        <p class="welcome-final__desc">
          Welcome to AFX Connect. You're now connected to
          <strong>${this.esc(lga?.name || 'your LGA')}</strong>.
          Your community feed is ready.
        </p>
      </div>
    `;
  }

  afterMount() {
    this._mountNextButton();
    this._bindNav();
  }

  _mountNextButton() {
    const mount = this.$('#next-btn-mount');
    if (!mount) return;

    const isLast = this.state.step === FEATURES.length;

    this._nextBtn = this.addChild(new Button({
      label: isLast ? 'Go to my feed →' : 'Next',
      variant: 'primary',
      size: 'md',
      onClick: () => this._handleNext(),
    }));
    this._nextBtn.mount(mount);
  }

  _bindNav() {
    this.delegate('[data-prev]', 'click', () => {
      if (this.state.step > 0) this.setState({ step: this.state.step - 1 });
    });

    this.delegate('[data-skip]', 'click', () => {
      router.replace('/home');
    });
  }

  _handleNext() {
    const nextStep = this.state.step + 1;
    if (nextStep > FEATURES.length) {
      router.replace('/home');
    } else {
      this.setState({ step: nextStep });
    }
  }
}
