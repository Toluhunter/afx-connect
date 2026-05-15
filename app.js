/**
 * AFX Connect — Application Bootstrap
 * ============================================================
 * This is the single entry point. Executed once on page load.
 *
 * Responsibilities:
 *   1. Restore session from sessionStorage (if any)
 *   2. Hydrate the store with session data
 *   3. Register all routes (web + admin)
 *   4. Start the router
 *
 * Order matters:
 *   Session must be restored BEFORE the router starts,
 *   because the router's guards read from the store.
 */

import { store } from './core/store.js';
import { router, requireAuth, requireAdmin, requireCitizen, redirectIfAuthenticated } from './core/router.js';
import { loadSession } from './utils/storage.js';

// ─── 1. Restore Session ───────────────────────────────────────────────────

const session = loadSession();

if (session?.token) {
  store.isAuthenticated = true;
  store.role = session.role;
  store.authToken = session.token;

  if (session.role === 'citizen' && session.user) {
    store.currentUser = session.user;
    store.currentLGA = session.user.lgaId
      ? { id: session.user.lgaId, name: session.user.lgaName }
      : null;
  }

  if (session.role === 'admin' && session.admin) {
    store.currentAdmin = session.admin;
  }
}

// ─── 2. Register Web App Routes ───────────────────────────────────────────

router.register('web', [

  // ── Public Auth Routes ──────────────────────────────────────────────
  {
    path: '/',
    component: () => import('./pages/web/auth/Landing.js'),
    guards: [redirectIfAuthenticated],
    meta: { title: 'Welcome' },
  },
  {
    path: '/login',
    component: () => import('./pages/web/auth/Login.js'),
    guards: [redirectIfAuthenticated],
    meta: { title: 'Log In' },
  },
  {
    path: '/signup',
    component: () => import('./pages/web/auth/Signup.js'),
    guards: [redirectIfAuthenticated],
    meta: { title: 'Create Account' },
  },
  {
    path: '/verify-phone',
    component: () => import('./pages/web/auth/VerifyPhone.js'),
    guards: [redirectIfAuthenticated],
    meta: { title: 'Verify Phone' },
  },
  {
    path: '/verification-success',
    component: () => import('./pages/web/auth/VerificationSuccess.js'),
    guards: [redirectIfAuthenticated],
    meta: { title: 'Verified!' },
  },
  {
    path: '/forgot-password',
    component: () => import('./pages/web/auth/ForgotPassword.js'),
    guards: [redirectIfAuthenticated],
    meta: { title: 'Forgot Password' },
  },
  {
    path: '/verify-identity',
    component: () => import('./pages/web/auth/VerifyIdentity.js'),
    guards: [redirectIfAuthenticated],
    meta: { title: 'Verify Identity' },
  },
  {
    path: '/reset-credentials',
    component: () => import('./pages/web/auth/ResetCredentials.js'),
    guards: [redirectIfAuthenticated],
    meta: { title: 'Reset Password' },
  },

  // ── Protected Onboarding ────────────────────────────────────────────
  {
    path: '/select-lga',
    component: () => import('./pages/web/auth/SelectLGA.js'),
    guards: [requireAuth, requireCitizen],
    meta: { title: 'Select Your LGA' },
  },
  {
    path: '/welcome',
    component: () => import('./pages/web/auth/Welcome.js'),
    guards: [requireAuth, requireCitizen],
    meta: { title: 'Welcome to AFX Connect' },
  },

  // ── Main App Routes (citizen only) ──────────────────────────────────
  {
    path: '/home',
    component: () => import('./pages/web/app/Home.js'),
    guards: [requireAuth, requireCitizen],
    meta: { title: 'Home' },
  },
  {
    path: '/trending',
    component: () => import('./pages/web/app/Trending.js'),
    guards: [requireAuth, requireCitizen],
    meta: { title: 'Trending' },
  },
  {
    path: '/trending/:id',
    component: () => import('./pages/web/app/TrendingDetail.js'),
    guards: [requireAuth, requireCitizen],
    meta: { title: 'Article' },
  },
  {
    path: '/reels',
    component: () => import('./pages/web/app/Reels.js'),
    guards: [requireAuth, requireCitizen],
    meta: { title: 'Reels' },
  },
  {
    path: '/reels/:id',
    component: () => import('./pages/web/app/ReelDetail.js'),
    guards: [requireAuth, requireCitizen],
    meta: { title: 'Reel' },
  },
  {
    path: '/chat',
    component: () => import('./pages/web/app/Chat.js'),
    guards: [requireAuth, requireCitizen],
    meta: { title: 'Community Chat' },
  },
  {
    path: '/notifications',
    component: () => import('./pages/web/app/Notifications.js'),
    guards: [requireAuth, requireCitizen],
    meta: { title: 'Notifications' },
  },
  {
    path: '/settings',
    component: () => import('./pages/web/app/Settings.js'),
    guards: [requireAuth, requireCitizen],
    meta: { title: 'Settings' },
  },
  {
    path: '/profile',
    component: () => import('./pages/web/app/Profile.js'),
    guards: [requireAuth, requireCitizen],
    meta: { title: 'My Profile' },
  },

  // ── 404 ─────────────────────────────────────────────────────────────
  {
    path: '/404',
    component: () => import('./pages/web/NotFound.js'),
    meta: { title: 'Page Not Found' },
  },
  {
    path: '*',
    component: () => import('./pages/web/NotFound.js'),
    meta: { title: 'Page Not Found' },
  },
]);

// ─── 3. Register Admin Routes ─────────────────────────────────────────────

router.register('admin', [

  // ── Admin Auth ──────────────────────────────────────────────────────
  {
    path: '/admin/login',
    component: () => import('./pages/admin/auth/AdminLogin.js'),
    // Note: no redirectIfAuthenticated guard — an admin visiting /admin/login
    // while authenticated is redirected to /admin by requireAdmin below
    // NOT here. This prevents citizens from seeing the admin login.
    meta: { title: 'Admin Login' },
  },

  // ── Admin App (admin role only) ─────────────────────────────────────
  {
    path: '/admin',
    component: () => import('./pages/admin/app/Dashboard.js'),
    guards: [requireAdmin],
    meta: { title: 'Dashboard' },
  },
  {
    path: '/admin/users',
    component: () => import('./pages/admin/app/Users.js'),
    guards: [requireAdmin],
    meta: { title: 'User Management' },
  },
  {
    path: '/admin/news',
    component: () => import('./pages/admin/app/News.js'),
    guards: [requireAdmin],
    meta: { title: 'News Headlines' },
  },
  {
    path: '/admin/reels',
    component: () => import('./pages/admin/app/AdminReels.js'),
    guards: [requireAdmin],
    meta: { title: 'Reels' },
  },
  {
    path: '/admin/trending',
    component: () => import('./pages/admin/app/Trending.js'),
    guards: [requireAdmin],
    meta: { title: 'Trending News' },
  },
  {
    path: '/admin/chat',
    component: () => import('./pages/admin/app/ChatManagement.js'),
    guards: [requireAdmin],
    meta: { title: 'Chat Management' },
  },
  {
    path: '/admin/adverts',
    component: () => import('./pages/admin/app/Adverts.js'),
    guards: [requireAdmin],
    meta: { title: 'Advert Management' },
  },
  {
    path: '/admin/analytics',
    component: () => import('./pages/admin/app/Analytics.js'),
    guards: [requireAdmin],
    meta: { title: 'Governance Analytics' },
  },
  {
    path: '/admin/traffic',
    component: () => import('./pages/admin/app/Traffic.js'),
    guards: [requireAdmin],
    meta: { title: 'Site Traffic' },
  },
  {
    path: '/admin/settings',
    component: () => import('./pages/admin/app/AdminSettings.js'),
    guards: [requireAdmin],
    meta: { title: 'Admin Settings' },
  },

  // ── Admin 404 ────────────────────────────────────────────────────────
  // Any /admin/* path not matched above ends up here.
  // Citizens who type /admin/* directly are caught by requireAdmin first.
  {
    path: '/admin/404',
    component: () => import('./pages/admin/NotFound.js'),
    guards: [requireAdmin],
    meta: { title: 'Page Not Found' },
  },
  {
    path: '/admin/*',
    component: () => import('./pages/admin/NotFound.js'),
    guards: [requireAdmin],
    meta: { title: 'Page Not Found' },
  },
]);

// ─── 4. Global Router Hooks ───────────────────────────────────────────────

/**
 * Show/hide a minimal page-loading indicator on every navigation.
 * Components can also call setPageLoading() manually for async ops.
 */
router.beforeEach(({ to }) => {
  // Add page-enter class to #app after each navigation
  // (handled in afterEach)
});

router.afterEach(() => {
  const app = document.getElementById('app');
  if (app) {
    app.classList.remove('page-enter');
    // Trigger reflow to restart the animation
    void app.offsetWidth;
    app.classList.add('page-enter');
  }
});

// ─── 5. Start the Router ──────────────────────────────────────────────────

router.start('#app');
