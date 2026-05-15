/**
 * AFX Connect — API Client
 * ============================================================
 * Single source of truth for ALL data operations.
 *
 * Current mode: MOCK — returns realistic fixture data with
 * simulated network latency.
 *
 * When PHP backend is ready:
 *   1. Replace _request() internals with real fetch() calls
 *   2. Update BASE_URL to the PHP API endpoint
 *   3. Nothing else in the codebase changes
 *
 * Contract rules:
 *   - Every function is async and returns a Promise
 *   - Success: returns { data: <payload>, meta: { ... } }
 *   - Failure: returns { error: { code, message } }
 *   - Never throws — always returns a structured response
 *   - Auth token is read from the store on every call
 *   - Role is validated server-side AND in mock responses
 *
 * Usage:
 *   import { api } from '../api/client.js';
 *   const res = await api.auth.login({ phone, password });
 *   if (res.error) { showToast('error', res.error.message); return; }
 *   const { token, user } = res.data;
 */

import { store } from '../core/store.js';

// ─── Config ───────────────────────────────────────────────────────────────

const BASE_URL = '/api'; // PHP backend root — unused in mock mode
const MOCK_DELAY_MS = 350; // Simulate realistic network latency
const MOCK_SLOW_MS = 800;  // For heavier operations (file upload, etc.)

// ─── Mock Data Fixtures ───────────────────────────────────────────────────

const MOCK = {
  // ── LGAs ────────────────────────────────────────────────────────────
  lgas: [
    { id: 1, name: 'Agege', state: 'Lagos' },
    { id: 2, name: 'Ajeromi-Ifelodun', state: 'Lagos' },
    { id: 3, name: 'Alimosho', state: 'Lagos' },
    { id: 4, name: 'Amuwo-Odofin', state: 'Lagos' },
    { id: 5, name: 'Apapa', state: 'Lagos' },
    { id: 6, name: 'Badagry', state: 'Lagos' },
    { id: 7, name: 'Epe', state: 'Lagos' },
    { id: 8, name: 'Eti-Osa', state: 'Lagos' },
    { id: 9, name: 'Ibeju-Lekki', state: 'Lagos' },
    { id: 10, name: 'Ifako-Ijaiye', state: 'Lagos' },
    { id: 11, name: 'Ikeja', state: 'Lagos' },
    { id: 12, name: 'Ikorodu', state: 'Lagos' },
    { id: 13, name: 'Kosofe', state: 'Lagos' },
    { id: 14, name: 'Lagos Island', state: 'Lagos' },
    { id: 15, name: 'Lagos Mainland', state: 'Lagos' },
    { id: 16, name: 'Mushin', state: 'Lagos' },
    { id: 17, name: 'Ojo', state: 'Lagos' },
    { id: 18, name: 'Oshodi-Isolo', state: 'Lagos' },
    { id: 19, name: 'Shomolu', state: 'Lagos' },
    { id: 20, name: 'Surulere', state: 'Lagos' },
  ],

  // ── Users ────────────────────────────────────────────────────────────
  users: [
    {
      id: 1, name: 'Adaeze Okonkwo', phone: '+2348031234567',
      lgaId: 11, lgaName: 'Ikeja', avatarUrl: null,
      isVerified: true, status: 'active',
      createdAt: '2024-11-15T09:23:00Z', lastSeen: '2025-05-10T14:00:00Z',
    },
    {
      id: 2, name: 'Emeka Nwosu', phone: '+2348059876543',
      lgaId: 3, lgaName: 'Alimosho', avatarUrl: null,
      isVerified: true, status: 'active',
      createdAt: '2024-12-01T11:00:00Z', lastSeen: '2025-05-09T08:30:00Z',
    },
    {
      id: 3, name: 'Fatima Bello', phone: '+2348121112233',
      lgaId: 8, lgaName: 'Eti-Osa', avatarUrl: null,
      isVerified: false, status: 'suspended',
      createdAt: '2025-01-20T16:45:00Z', lastSeen: '2025-04-22T10:00:00Z',
    },
    {
      id: 4, name: 'Chukwuemeka Eze', phone: '+2347045556677',
      lgaId: 11, lgaName: 'Ikeja', avatarUrl: null,
      isVerified: true, status: 'active',
      createdAt: '2025-02-05T08:15:00Z', lastSeen: '2025-05-11T19:00:00Z',
    },
    {
      id: 5, name: 'Ngozi Adeyemi', phone: '+2348167778899',
      lgaId: 20, lgaName: 'Surulere', avatarUrl: null,
      isVerified: true, status: 'active',
      createdAt: '2025-03-10T13:30:00Z', lastSeen: '2025-05-12T07:45:00Z',
    },
    {
      id: 6, name: 'Segun Lawal', phone: '+2348033334455',
      lgaId: 15, lgaName: 'Lagos Mainland', avatarUrl: null,
      isVerified: false, status: 'pending',
      createdAt: '2025-04-01T10:00:00Z', lastSeen: '2025-04-01T10:05:00Z',
    },
    {
      id: 7, name: 'Amina Yusuf', phone: '+2347011122233',
      lgaId: 5, lgaName: 'Apapa', avatarUrl: null,
      isVerified: true, status: 'active',
      createdAt: '2025-01-08T09:00:00Z', lastSeen: '2025-05-13T12:00:00Z',
    },
    {
      id: 8, name: 'Obinna Obi', phone: '+2348099988877',
      lgaId: 12, lgaName: 'Ikorodu', avatarUrl: null,
      isVerified: true, status: 'active',
      createdAt: '2024-10-30T14:20:00Z', lastSeen: '2025-05-08T16:30:00Z',
    },
  ],

  // ── Admins ───────────────────────────────────────────────────────────
  admins: [
    {
      id: 101, name: 'Oluwaseun Adeyemi', email: 'admin@afx.gov.ng',
      role: 'super_admin', avatarUrl: null, lastLogin: '2025-05-13T08:00:00Z',
    },
    {
      id: 102, name: 'Chidi Okafor', email: 'chidi@afx.gov.ng',
      role: 'admin', avatarUrl: null, lastLogin: '2025-05-12T14:30:00Z',
    },
    {
      id: 103, name: 'Blessing Eze', email: 'blessing@afx.gov.ng',
      role: 'moderator', avatarUrl: null, lastLogin: '2025-05-11T09:15:00Z',
    },
  ],

  // ── News Headlines ───────────────────────────────────────────────────
  news: [
    {
      id: 1, lgaId: 11, lgaName: 'Ikeja',
      title: 'Ikeja LGA Launches Free Healthcare Initiative for Residents',
      summary: 'The Ikeja Local Government Area has announced a comprehensive free healthcare programme covering over 50,000 residents starting June 2025.',
      body: 'The Ikeja Local Government Area chairman, in a press conference held at the LGA secretariat, announced the launch of a groundbreaking free healthcare initiative. The programme, funded through a combination of federal allocation and private sector partnerships, will provide free primary healthcare services to all registered residents...',
      imageUrl: null, category: 'Health', status: 'published',
      authorId: 101, authorName: 'Oluwaseun Adeyemi',
      views: 4821, publishedAt: '2025-05-10T09:00:00Z', createdAt: '2025-05-09T15:00:00Z',
    },
    {
      id: 2, lgaId: 11, lgaName: 'Ikeja',
      title: 'Road Rehabilitation: Obafemi Awolowo Way Gets Major Upgrade',
      summary: 'Construction works on Obafemi Awolowo Way in Ikeja are set to commence next Monday, with an 8-week completion timeline.',
      body: 'After months of petitions from residents and business owners, the Ikeja LGA has finally approved a ₦450 million road rehabilitation contract for Obafemi Awolowo Way...',
      imageUrl: null, category: 'Infrastructure', status: 'published',
      authorId: 102, authorName: 'Chidi Okafor',
      views: 3102, publishedAt: '2025-05-08T11:30:00Z', createdAt: '2025-05-07T10:00:00Z',
    },
    {
      id: 3, lgaId: 3, lgaName: 'Alimosho',
      title: 'Alimosho Waste Management Drive Records 80% Coverage',
      summary: 'The quarterly waste management exercise in Alimosho has achieved record coverage, reaching 8 out of 10 wards.',
      body: 'Alimosho LGA, in partnership with the Lagos State Waste Management Authority (LAWMA), has concluded its Q2 sanitation drive...',
      imageUrl: null, category: 'Environment', status: 'published',
      authorId: 101, authorName: 'Oluwaseun Adeyemi',
      views: 1890, publishedAt: '2025-05-06T08:00:00Z', createdAt: '2025-05-05T14:00:00Z',
    },
    {
      id: 4, lgaId: 11, lgaName: 'Ikeja',
      title: 'Youth Empowerment Summit Scheduled for May 28',
      summary: 'Over 2,000 young residents expected to attend the annual skills acquisition summit at Ikeja Local Government Hall.',
      body: 'The Ikeja LGA Youth Development Office has announced the 5th Annual Youth Empowerment Summit...',
      imageUrl: null, category: 'Education', status: 'draft',
      authorId: 103, authorName: 'Blessing Eze',
      views: 0, publishedAt: null, createdAt: '2025-05-12T16:00:00Z',
    },
    {
      id: 5, lgaId: 8, lgaName: 'Eti-Osa',
      title: 'Lekki Coastal Road Extension Approved in State Budget',
      summary: 'Lagos State government confirms ₦2.1 billion allocation for the Lekki coastal road extension project.',
      body: 'The Lagos State government has given the green light to a major infrastructure expansion project...',
      imageUrl: null, category: 'Infrastructure', status: 'published',
      authorId: 102, authorName: 'Chidi Okafor',
      views: 6741, publishedAt: '2025-05-11T07:00:00Z', createdAt: '2025-05-10T12:00:00Z',
    },
  ],

  // ── Reels ────────────────────────────────────────────────────────────
  reels: [
    {
      id: 1, lgaId: 11, lgaName: 'Ikeja',
      title: 'Chairman Addresses Flooding Issues in Ikeja North',
      description: 'LGA Chairman speaks directly to residents about the ongoing drainage project.',
      videoUrl: null, thumbnailUrl: null,
      duration: 62, views: 12403, status: 'published',
      authorId: 101, authorName: 'Oluwaseun Adeyemi',
      publishedAt: '2025-05-09T10:00:00Z', createdAt: '2025-05-08T16:00:00Z',
    },
    {
      id: 2, lgaId: 11, lgaName: 'Ikeja',
      title: 'Community Town Hall: May 2025 Highlights',
      description: 'Key takeaways from the May 2025 town hall meeting with LGA officials.',
      videoUrl: null, thumbnailUrl: null,
      duration: 145, views: 8920, status: 'published',
      authorId: 102, authorName: 'Chidi Okafor',
      publishedAt: '2025-05-07T14:00:00Z', createdAt: '2025-05-06T11:00:00Z',
    },
    {
      id: 3, lgaId: 3, lgaName: 'Alimosho',
      title: 'New Market Construction: Ground Breaking Ceremony',
      description: 'Watch the official ground-breaking ceremony for the new Alimosho central market.',
      videoUrl: null, thumbnailUrl: null,
      duration: 90, views: 5610, status: 'published',
      authorId: 101, authorName: 'Oluwaseun Adeyemi',
      publishedAt: '2025-05-05T09:00:00Z', createdAt: '2025-05-04T15:00:00Z',
    },
    {
      id: 4, lgaId: 11, lgaName: 'Ikeja',
      title: 'Free Medical Outreach: Day One Coverage',
      description: 'Behind-the-scenes footage from the first day of the free healthcare outreach programme.',
      videoUrl: null, thumbnailUrl: null,
      duration: 78, views: 0, status: 'draft',
      authorId: 103, authorName: 'Blessing Eze',
      publishedAt: null, createdAt: '2025-05-13T10:00:00Z',
    },
  ],

  // ── Trending News ────────────────────────────────────────────────────
  trending: [
    {
      id: 1, lgaId: 11, lgaName: 'Ikeja',
      title: 'BREAKING: Lagos State Governor Visits Ikeja LGA Secretariat',
      summary: 'Governor makes surprise visit to inspect ongoing infrastructure projects across Ikeja.',
      sourceUrl: 'https://example.com/news/1',
      sourceName: 'Lagos State Government Portal',
      imageUrl: null, category: 'Governance', status: 'active',
      engagementScore: 9821, createdAt: '2025-05-13T06:00:00Z',
    },
    {
      id: 2, lgaId: 11, lgaName: 'Ikeja',
      title: 'Power Restoration: 18-Hour Electricity Improvement Plan Takes Effect',
      summary: 'EKEDC announces new power distribution schedule guaranteeing minimum 18 hours daily supply.',
      sourceUrl: 'https://example.com/news/2',
      sourceName: 'Eko Electricity Distribution Company',
      imageUrl: null, category: 'Utilities', status: 'active',
      engagementScore: 7654, createdAt: '2025-05-12T14:00:00Z',
    },
    {
      id: 3, lgaId: 3, lgaName: 'Alimosho',
      title: 'Alimosho Records Lowest Crime Rate in Five Years',
      summary: 'Lagos State Police Command releases quarterly report showing significant drop in reported incidents.',
      sourceUrl: 'https://example.com/news/3',
      sourceName: 'Lagos State Police Command',
      imageUrl: null, category: 'Security', status: 'active',
      engagementScore: 5432, createdAt: '2025-05-11T09:30:00Z',
    },
  ],

  // ── Notifications ────────────────────────────────────────────────────
  notifications: [
    {
      id: 1, userId: 1,
      category: 'Official',
      title: 'Healthcare Programme Registration Open',
      body: 'Registration for the Ikeja Free Healthcare Initiative is now open. Visit the secretariat or register online.',
      isRead: false, createdAt: '2025-05-10T09:15:00Z',
    },
    {
      id: 2, userId: 1,
      category: 'Community',
      title: 'New Post in Ikeja Community Chat',
      body: 'Adaeze Okonkwo replied to a discussion you follow: "Road Repairs on Allen Avenue".',
      isRead: false, createdAt: '2025-05-10T08:00:00Z',
    },
    {
      id: 3, userId: 1,
      category: 'Security Alert',
      title: 'Security Advisory: Ikeja Area',
      body: 'The Lagos State Police Command has issued a security advisory for the Ikeja area. Please be vigilant.',
      isRead: true, createdAt: '2025-05-09T20:00:00Z',
    },
    {
      id: 4, userId: 1,
      category: 'Event',
      title: 'Youth Summit — Register Now',
      body: 'The Annual Youth Empowerment Summit holds on May 28. Secure your spot today.',
      isRead: true, createdAt: '2025-05-08T11:00:00Z',
    },
  ],

  // ── Chat / Support Tickets ────────────────────────────────────────────
  chatTickets: [
    {
      id: 1, userId: 1, userName: 'Adaeze Okonkwo', lgaId: 11,
      subject: 'Drainage issue on my street',
      lastMessage: 'The flooding has gotten worse since the last rain.',
      status: 'open', priority: 'high',
      messageCount: 4, createdAt: '2025-05-11T10:00:00Z', updatedAt: '2025-05-13T08:30:00Z',
    },
    {
      id: 2, userId: 2, userName: 'Emeka Nwosu', lgaId: 3,
      subject: 'When is the market being built?',
      lastMessage: 'I heard the groundbreaking was done but no work is ongoing.',
      status: 'active', priority: 'medium',
      messageCount: 7, createdAt: '2025-05-09T14:00:00Z', updatedAt: '2025-05-12T11:00:00Z',
    },
    {
      id: 3, userId: 5, userName: 'Ngozi Adeyemi', lgaId: 20,
      subject: 'Street light out for 3 weeks',
      lastMessage: 'Nobody has come to fix it. It is dangerous at night.',
      status: 'flagged', priority: 'high',
      messageCount: 2, createdAt: '2025-05-07T09:00:00Z', updatedAt: '2025-05-07T09:45:00Z',
    },
    {
      id: 4, userId: 7, userName: 'Amina Yusuf', lgaId: 5,
      subject: 'Thank you for quick response',
      lastMessage: 'The road has been fixed. Thank you very much.',
      status: 'resolved', priority: 'low',
      messageCount: 9, createdAt: '2025-04-28T08:00:00Z', updatedAt: '2025-05-05T10:00:00Z',
    },
  ],

  // ── Chat Messages ─────────────────────────────────────────────────────
  chatMessages: {
    1: [
      { id: 1, ticketId: 1, senderId: 1, senderName: 'Adaeze Okonkwo', senderRole: 'citizen', message: 'Hello, I want to report a drainage problem on my street.', createdAt: '2025-05-11T10:00:00Z' },
      { id: 2, ticketId: 1, senderId: 102, senderName: 'Chidi Okafor', senderRole: 'admin', message: 'Hello Adaeze! Thank you for reaching out. Can you please provide your street name and nearest landmark?', createdAt: '2025-05-11T10:05:00Z' },
      { id: 3, ticketId: 1, senderId: 1, senderName: 'Adaeze Okonkwo', senderRole: 'citizen', message: 'It is on Salvation Road, close to the LASUTH gate. The drainage channel is blocked.', createdAt: '2025-05-11T10:08:00Z' },
      { id: 4, ticketId: 1, senderId: 1, senderName: 'Adaeze Okonkwo', senderRole: 'citizen', message: 'The flooding has gotten worse since the last rain.', createdAt: '2025-05-13T08:30:00Z' },
    ],
  },

  // ── Adverts ──────────────────────────────────────────────────────────
  adverts: [
    {
      id: 1, title: 'Ikeja Trade Fair 2025',
      advertiser: 'Ikeja Chamber of Commerce',
      imageUrl: null, targetLgaIds: [11],
      status: 'active', type: 'banner',
      impressions: 14500, clicks: 892,
      startDate: '2025-05-01', endDate: '2025-05-31',
      createdAt: '2025-04-28T09:00:00Z',
    },
    {
      id: 2, title: 'Lagos State Skills Acquisition Programme',
      advertiser: 'Lagos State Government',
      imageUrl: null, targetLgaIds: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20],
      status: 'active', type: 'banner',
      impressions: 98210, clicks: 7650,
      startDate: '2025-04-15', endDate: '2025-06-15',
      createdAt: '2025-04-10T11:00:00Z',
    },
    {
      id: 3, title: 'AfriHealth Insurance — Free Enrollment',
      advertiser: 'AfriHealth Ltd',
      imageUrl: null, targetLgaIds: [8, 9, 11],
      status: 'paused', type: 'interstitial',
      impressions: 4200, clicks: 310,
      startDate: '2025-05-10', endDate: '2025-06-10',
      createdAt: '2025-05-08T14:00:00Z',
    },
  ],

  // ── Analytics ────────────────────────────────────────────────────────
  adminMetrics: {
    totalUsers: 84203,
    activeUsersToday: 12841,
    newUsersThisWeek: 1203,
    newUsersLastWeek: 987,
    totalNewsPublished: 342,
    totalReelsPublished: 118,
    totalChatTickets: 4821,
    openTickets: 94,
    resolvedTickets: 4727,
    avgTicketResolutionHours: 6.4,
    totalAdverts: 12,
    activeAdverts: 7,
  },

  trafficData: {
    daily: [
      { date: '2025-05-07', pageViews: 34200, uniqueVisitors: 12100 },
      { date: '2025-05-08', pageViews: 38900, uniqueVisitors: 13400 },
      { date: '2025-05-09', pageViews: 31200, uniqueVisitors: 11800 },
      { date: '2025-05-10', pageViews: 42100, uniqueVisitors: 15200 },
      { date: '2025-05-11', pageViews: 39800, uniqueVisitors: 14300 },
      { date: '2025-05-12', pageViews: 28400, uniqueVisitors: 10900 },
      { date: '2025-05-13', pageViews: 45600, uniqueVisitors: 16800 },
    ],
    topLGAs: [
      { lgaId: 11, lgaName: 'Ikeja', sessions: 18420 },
      { lgaId: 3, lgaName: 'Alimosho', sessions: 14830 },
      { lgaId: 8, lgaName: 'Eti-Osa', sessions: 11200 },
      { lgaId: 20, lgaName: 'Surulere', sessions: 9840 },
      { lgaId: 15, lgaName: 'Lagos Mainland', sessions: 8320 },
    ],
    deviceBreakdown: { mobile: 74, desktop: 19, tablet: 7 },
  },
};

// ─── Internal Helpers ─────────────────────────────────────────────────────

/** Simulates network latency */
const _delay = (ms = MOCK_DELAY_MS) =>
  new Promise((resolve) => setTimeout(resolve, ms));

/** Wraps data in a success envelope */
const _ok = (data, meta = {}) => ({ data, meta });

/** Wraps an error in an error envelope */
const _err = (code, message) => ({ error: { code, message } });

/**
 * Validates that the current session has the required role.
 * In mock mode, this reads from the store.
 * In real mode, the server enforces this — this is just UX guard.
 */
function _requireRole(requiredRole) {
  if (!store.isAuthenticated) {
    return _err('UNAUTHENTICATED', 'You must be logged in to perform this action.');
  }
  if (store.role !== requiredRole) {
    return _err('FORBIDDEN', 'You do not have permission to perform this action.');
  }
  return null; // null = no error
}

/** Paginates an array */
function _paginate(arr, page = 1, perPage = 20) {
  const total = arr.length;
  const totalPages = Math.ceil(total / perPage);
  const offset = (page - 1) * perPage;
  const items = arr.slice(offset, offset + perPage);
  return { items, meta: { page, perPage, total, totalPages } };
}

// ─── API Namespaces ───────────────────────────────────────────────────────

const auth = {
  /**
   * Citizen login — phone + password.
   * @param {{ phone: string, password: string }} credentials
   */
  async login({ phone, password }) {
    await _delay();
    const user = MOCK.users.find((u) => u.phone === phone);
    if (!user || password.length < 6) {
      return _err('INVALID_CREDENTIALS', 'Incorrect phone number or password.');
    }
    if (user.status === 'suspended') {
      return _err('ACCOUNT_SUSPENDED', 'This account has been suspended. Contact support.');
    }
    const token = `mock_citizen_token_${user.id}_${Date.now()}`;
    return _ok({ token, user, role: 'citizen' });
  },

  /**
   * Citizen sign-up — name, phone, password, lgaId.
   * @param {{ name: string, phone: string, password: string, lgaId: number }} data
   */
  async register({ name, phone, password, lgaId }) {
    await _delay(MOCK_SLOW_MS);
    const exists = MOCK.users.find((u) => u.phone === phone);
    if (exists) {
      return _err('PHONE_TAKEN', 'An account with this phone number already exists.');
    }
    const lga = MOCK.lgas.find((l) => l.id === lgaId);
    if (!lga) return _err('INVALID_LGA', 'Invalid LGA selected.');

    const newUser = {
      id: MOCK.users.length + 1, name, phone, lgaId, lgaName: lga.name,
      avatarUrl: null, isVerified: false, status: 'active',
      createdAt: new Date().toISOString(), lastSeen: new Date().toISOString(),
    };
    MOCK.users.push(newUser);
    return _ok({ message: 'Account created. OTP sent to your phone.', userId: newUser.id });
  },

  /**
   * Verify phone OTP (4-digit, post-registration).
   * @param {{ userId: number, otp: string }} data
   */
  async verifyPhone({ userId, otp }) {
    await _delay();
    if (otp !== '1234') return _err('INVALID_OTP', 'Incorrect OTP. Please try again.');
    const user = MOCK.users.find((u) => u.id === userId);
    if (user) user.isVerified = true;
    return _ok({ message: 'Phone verified successfully.' });
  },

  /**
   * Request password reset — sends OTP to phone.
   * @param {{ phone: string }} data
   */
  async forgotPassword({ phone }) {
    await _delay();
    const user = MOCK.users.find((u) => u.phone === phone);
    if (!user) return _err('USER_NOT_FOUND', 'No account found with this phone number.');
    return _ok({ message: 'OTP sent to your phone.', userId: user.id });
  },

  /**
   * Verify identity OTP (6-digit, for password reset).
   * @param {{ userId: number, otp: string }} data
   */
  async verifyIdentity({ userId, otp }) {
    await _delay();
    if (otp !== '123456') return _err('INVALID_OTP', 'Incorrect OTP. Please try again.');
    const resetToken = `mock_reset_token_${userId}_${Date.now()}`;
    return _ok({ resetToken });
  },

  /**
   * Reset password using a valid reset token.
   * @param {{ resetToken: string, newPassword: string }} data
   */
  async resetPassword({ resetToken, newPassword }) {
    await _delay();
    if (!resetToken.startsWith('mock_reset_token_')) {
      return _err('INVALID_TOKEN', 'This reset link is invalid or has expired.');
    }
    if (newPassword.length < 8) {
      return _err('WEAK_PASSWORD', 'Password must be at least 8 characters.');
    }
    return _ok({ message: 'Password reset successful. You can now log in.' });
  },

  /**
   * Admin login — email + password.
   * @param {{ email: string, password: string }} credentials
   */
  async adminLogin({ email, password }) {
    await _delay();
    const admin = MOCK.admins.find((a) => a.email === email);
    if (!admin || password.length < 6) {
      return _err('INVALID_CREDENTIALS', 'Incorrect email or password.');
    }
    const token = `mock_admin_token_${admin.id}_${Date.now()}`;
    return _ok({ token, admin, role: 'admin' });
  },

  /** Logs out the current session */
  async logout() {
    await _delay(100);
    return _ok({ message: 'Logged out successfully.' });
  },

  /**
   * Resend OTP.
   * @param {{ userId: number, type: 'phone'|'identity' }} data
   */
  async resendOtp({ userId, type }) {
    await _delay();
    return _ok({ message: `OTP resent for ${type} verification.` });
  },
};

const lgas = {
  /** Returns the full list of LGAs */
  async getAll() {
    await _delay(200);
    return _ok(MOCK.lgas);
  },

  /**
   * Returns a single LGA by ID.
   * @param {number} id
   */
  async getById(id) {
    await _delay(150);
    const lga = MOCK.lgas.find((l) => l.id === id);
    if (!lga) return _err('NOT_FOUND', 'LGA not found.');
    return _ok(lga);
  },
};

const users = {
  /**
   * Returns the profile of the currently authenticated citizen.
   */
  async getProfile() {
    await _delay();
    const guard = _requireRole('citizen');
    if (guard) return guard;
    const user = MOCK.users.find((u) => u.id === store.currentUser?.id);
    if (!user) return _err('NOT_FOUND', 'User not found.');
    return _ok(user);
  },

  /**
   * Updates the current citizen's profile.
   * @param {{ name?: string, lgaId?: number, avatarUrl?: string }} data
   */
  async updateProfile(data) {
    await _delay(MOCK_SLOW_MS);
    const guard = _requireRole('citizen');
    if (guard) return guard;
    const user = MOCK.users.find((u) => u.id === store.currentUser?.id);
    if (!user) return _err('NOT_FOUND', 'User not found.');
    Object.assign(user, data);
    return _ok(user);
  },

  // ── Admin-facing user management ──────────────────────────────────

  /**
   * Admin: list all users with pagination and optional search.
   * @param {{ page?: number, perPage?: number, search?: string, status?: string, lgaId?: number }} opts
   */
  async adminList(opts = {}) {
    await _delay();
    const roleGuard = _requireRole('admin');
    if (roleGuard) return roleGuard;

    let list = [...MOCK.users];
    if (opts.search) {
      const q = opts.search.toLowerCase();
      list = list.filter(
        (u) => u.name.toLowerCase().includes(q) || u.phone.includes(q)
      );
    }
    if (opts.status) list = list.filter((u) => u.status === opts.status);
    if (opts.lgaId) list = list.filter((u) => u.lgaId === opts.lgaId);

    const { items, meta } = _paginate(list, opts.page, opts.perPage);
    return _ok(items, meta);
  },

  /**
   * Admin: get a single user by ID.
   * @param {number} id
   */
  async adminGetById(id) {
    await _delay();
    const roleGuard = _requireRole('admin');
    if (roleGuard) return roleGuard;
    const user = MOCK.users.find((u) => u.id === id);
    if (!user) return _err('NOT_FOUND', 'User not found.');
    return _ok(user);
  },

  /**
   * Admin: update a user's status or profile fields.
   * @param {number} id
   * @param {Object} data
   */
  async adminUpdate(id, data) {
    await _delay();
    const roleGuard = _requireRole('admin');
    if (roleGuard) return roleGuard;
    const user = MOCK.users.find((u) => u.id === id);
    if (!user) return _err('NOT_FOUND', 'User not found.');
    Object.assign(user, data);
    return _ok(user);
  },

  /**
   * Admin: suspend a user account.
   * @param {number} id
   */
  async adminSuspend(id) {
    return users.adminUpdate(id, { status: 'suspended' });
  },

  /**
   * Admin: reactivate a suspended account.
   * @param {number} id
   */
  async adminReactivate(id) {
    return users.adminUpdate(id, { status: 'active' });
  },
};

const news = {
  /**
   * Citizen: get published news for a given LGA.
   * @param {{ lgaId: number, page?: number, perPage?: number }} opts
   */
  async getForLGA({ lgaId, page = 1, perPage = 10 }) {
    await _delay();
    const items = MOCK.news.filter(
      (n) => n.lgaId === lgaId && n.status === 'published'
    );
    const { items: paged, meta } = _paginate(items, page, perPage);
    return _ok(paged, meta);
  },

  /**
   * Citizen: get a single published news article by ID.
   * @param {number} id
   */
  async getById(id) {
    await _delay();
    const item = MOCK.news.find((n) => n.id === id && n.status === 'published');
    if (!item) return _err('NOT_FOUND', 'Article not found.');
    return _ok(item);
  },

  // ── Admin ──────────────────────────────────────────────────────────

  /** Admin: list all news items (all statuses). */
  async adminList(opts = {}) {
    await _delay();
    const roleGuard = _requireRole('admin');
    if (roleGuard) return roleGuard;
    let list = [...MOCK.news];
    if (opts.status) list = list.filter((n) => n.status === opts.status);
    if (opts.lgaId) list = list.filter((n) => n.lgaId === opts.lgaId);
    const { items, meta } = _paginate(list, opts.page, opts.perPage);
    return _ok(items, meta);
  },

  /** Admin: create a news headline. */
  async adminCreate(data) {
    await _delay(MOCK_SLOW_MS);
    const roleGuard = _requireRole('admin');
    if (roleGuard) return roleGuard;
    const lga = MOCK.lgas.find((l) => l.id === data.lgaId);
    const admin = MOCK.admins.find((a) => a.id === store.currentAdmin?.id);
    const newItem = {
      id: MOCK.news.length + 1,
      lgaName: lga?.name || '',
      views: 0,
      authorId: admin?.id,
      authorName: admin?.name,
      createdAt: new Date().toISOString(),
      publishedAt: data.status === 'published' ? new Date().toISOString() : null,
      ...data,
    };
    MOCK.news.push(newItem);
    return _ok(newItem);
  },

  /** Admin: update a news item. */
  async adminUpdate(id, data) {
    await _delay();
    const roleGuard = _requireRole('admin');
    if (roleGuard) return roleGuard;
    const item = MOCK.news.find((n) => n.id === id);
    if (!item) return _err('NOT_FOUND', 'News item not found.');
    Object.assign(item, data);
    if (data.status === 'published' && !item.publishedAt) {
      item.publishedAt = new Date().toISOString();
    }
    return _ok(item);
  },

  /** Admin: delete a news item. */
  async adminDelete(id) {
    await _delay();
    const roleGuard = _requireRole('admin');
    if (roleGuard) return roleGuard;
    const idx = MOCK.news.findIndex((n) => n.id === id);
    if (idx === -1) return _err('NOT_FOUND', 'News item not found.');
    MOCK.news.splice(idx, 1);
    return _ok({ message: 'News item deleted.' });
  },
};

const reels = {
  /** Citizen: get published reels for a given LGA. */
  async getForLGA({ lgaId, page = 1, perPage = 12 }) {
    await _delay();
    const items = MOCK.reels.filter(
      (r) => r.lgaId === lgaId && r.status === 'published'
    );
    const { items: paged, meta } = _paginate(items, page, perPage);
    return _ok(paged, meta);
  },

  /** Citizen: get a single reel by ID. */
  async getById(id) {
    await _delay();
    const item = MOCK.reels.find((r) => r.id === id && r.status === 'published');
    if (!item) return _err('NOT_FOUND', 'Reel not found.');
    return _ok(item);
  },

  /** Admin: list all reels. */
  async adminList(opts = {}) {
    await _delay();
    const roleGuard = _requireRole('admin');
    if (roleGuard) return roleGuard;
    let list = [...MOCK.reels];
    if (opts.status) list = list.filter((r) => r.status === opts.status);
    if (opts.lgaId) list = list.filter((r) => r.lgaId === opts.lgaId);
    const { items, meta } = _paginate(list, opts.page, opts.perPage);
    return _ok(items, meta);
  },

  /** Admin: create a reel. */
  async adminCreate(data) {
    await _delay(MOCK_SLOW_MS);
    const roleGuard = _requireRole('admin');
    if (roleGuard) return roleGuard;
    const lga = MOCK.lgas.find((l) => l.id === data.lgaId);
    const admin = MOCK.admins.find((a) => a.id === store.currentAdmin?.id);
    const newItem = {
      id: MOCK.reels.length + 1,
      lgaName: lga?.name || '',
      views: 0,
      authorId: admin?.id,
      authorName: admin?.name,
      createdAt: new Date().toISOString(),
      publishedAt: data.status === 'published' ? new Date().toISOString() : null,
      ...data,
    };
    MOCK.reels.push(newItem);
    return _ok(newItem);
  },

  /** Admin: update a reel. */
  async adminUpdate(id, data) {
    await _delay();
    const roleGuard = _requireRole('admin');
    if (roleGuard) return roleGuard;
    const item = MOCK.reels.find((r) => r.id === id);
    if (!item) return _err('NOT_FOUND', 'Reel not found.');
    Object.assign(item, data);
    return _ok(item);
  },

  /** Admin: delete a reel. */
  async adminDelete(id) {
    await _delay();
    const roleGuard = _requireRole('admin');
    if (roleGuard) return roleGuard;
    const idx = MOCK.reels.findIndex((r) => r.id === id);
    if (idx === -1) return _err('NOT_FOUND', 'Reel not found.');
    MOCK.reels.splice(idx, 1);
    return _ok({ message: 'Reel deleted.' });
  },
};

const trending = {
  /** Citizen: get active trending news for a given LGA. */
  async getForLGA({ lgaId, page = 1, perPage = 10 }) {
    await _delay();
    const items = MOCK.trending.filter(
      (t) => t.lgaId === lgaId && t.status === 'active'
    );
    items.sort((a, b) => b.engagementScore - a.engagementScore);
    const { items: paged, meta } = _paginate(items, page, perPage);
    return _ok(paged, meta);
  },

  /** Admin: list all trending news items. */
  async adminList(opts = {}) {
    await _delay();
    const roleGuard = _requireRole('admin');
    if (roleGuard) return roleGuard;
    let list = [...MOCK.trending];
    if (opts.status) list = list.filter((t) => t.status === opts.status);
    const { items, meta } = _paginate(list, opts.page, opts.perPage);
    return _ok(items, meta);
  },

  /** Admin: create trending news entry. */
  async adminCreate(data) {
    await _delay();
    const roleGuard = _requireRole('admin');
    if (roleGuard) return roleGuard;
    const lga = MOCK.lgas.find((l) => l.id === data.lgaId);
    const newItem = {
      id: MOCK.trending.length + 1,
      lgaName: lga?.name || '',
      engagementScore: 0,
      createdAt: new Date().toISOString(),
      ...data,
    };
    MOCK.trending.push(newItem);
    return _ok(newItem);
  },

  /** Admin: update trending item. */
  async adminUpdate(id, data) {
    await _delay();
    const roleGuard = _requireRole('admin');
    if (roleGuard) return roleGuard;
    const item = MOCK.trending.find((t) => t.id === id);
    if (!item) return _err('NOT_FOUND', 'Trending item not found.');
    Object.assign(item, data);
    return _ok(item);
  },

  /** Admin: delete trending item. */
  async adminDelete(id) {
    await _delay();
    const roleGuard = _requireRole('admin');
    if (roleGuard) return roleGuard;
    const idx = MOCK.trending.findIndex((t) => t.id === id);
    if (idx === -1) return _err('NOT_FOUND', 'Trending item not found.');
    MOCK.trending.splice(idx, 1);
    return _ok({ message: 'Trending item deleted.' });
  },
};

const notifications = {
  /** Citizen: get notifications for the current user. */
  async getForUser({ page = 1, perPage = 20 } = {}) {
    await _delay();
    const guard = _requireRole('citizen');
    if (guard) return guard;
    const userId = store.currentUser?.id;
    const items = MOCK.notifications.filter((n) => n.userId === userId);
    items.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    const { items: paged, meta } = _paginate(items, page, perPage);
    return _ok(paged, meta);
  },

  /** Citizen: mark a notification as read. */
  async markRead(id) {
    await _delay(150);
    const guard = _requireRole('citizen');
    if (guard) return guard;
    const notif = MOCK.notifications.find((n) => n.id === id);
    if (notif) notif.isRead = true;
    return _ok({ message: 'Marked as read.' });
  },

  /** Citizen: mark all notifications as read. */
  async markAllRead() {
    await _delay(150);
    const guard = _requireRole('citizen');
    if (guard) return guard;
    const userId = store.currentUser?.id;
    MOCK.notifications.filter((n) => n.userId === userId).forEach((n) => {
      n.isRead = true;
    });
    return _ok({ message: 'All notifications marked as read.' });
  },

  /** Returns the unread count for the current user. */
  async getUnreadCount() {
    await _delay(100);
    const userId = store.currentUser?.id;
    if (!userId) return _ok({ count: 0 });
    const count = MOCK.notifications.filter(
      (n) => n.userId === userId && !n.isRead
    ).length;
    return _ok({ count });
  },
};

const chat = {
  /** Citizen: send a message / open a ticket. */
  async sendMessage({ subject, message }) {
    await _delay();
    const guard = _requireRole('citizen');
    if (guard) return guard;
    const user = store.currentUser;
    const ticket = {
      id: MOCK.chatTickets.length + 1,
      userId: user.id, userName: user.name, lgaId: user.lgaId,
      subject, lastMessage: message,
      status: 'open', priority: 'medium',
      messageCount: 1,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    MOCK.chatTickets.push(ticket);
    MOCK.chatMessages[ticket.id] = [{
      id: 1, ticketId: ticket.id,
      senderId: user.id, senderName: user.name, senderRole: 'citizen',
      message, createdAt: new Date().toISOString(),
    }];
    return _ok(ticket);
  },

  /** Citizen: get messages for a ticket. */
  async getMessages(ticketId) {
    await _delay();
    const messages = MOCK.chatMessages[ticketId] || [];
    return _ok(messages);
  },

  // ── Admin ──────────────────────────────────────────────────────────

  /** Admin: list chat tickets. */
  async adminListTickets(opts = {}) {
    await _delay();
    const roleGuard = _requireRole('admin');
    if (roleGuard) return roleGuard;
    let list = [...MOCK.chatTickets];
    if (opts.status) list = list.filter((t) => t.status === opts.status);
    if (opts.lgaId) list = list.filter((t) => t.lgaId === opts.lgaId);
    list.sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
    const { items, meta } = _paginate(list, opts.page, opts.perPage || 20);
    return _ok(items, meta);
  },

  /** Admin: reply to a ticket. */
  async adminReply(ticketId, message) {
    await _delay();
    const roleGuard = _requireRole('admin');
    if (roleGuard) return roleGuard;
    const admin = store.currentAdmin;
    const ticket = MOCK.chatTickets.find((t) => t.id === ticketId);
    if (!ticket) return _err('NOT_FOUND', 'Ticket not found.');
    const messages = MOCK.chatMessages[ticketId] || [];
    const newMsg = {
      id: messages.length + 1, ticketId,
      senderId: admin.id, senderName: admin.name, senderRole: 'admin',
      message, createdAt: new Date().toISOString(),
    };
    messages.push(newMsg);
    MOCK.chatMessages[ticketId] = messages;
    ticket.lastMessage = message;
    ticket.messageCount = messages.length;
    ticket.updatedAt = new Date().toISOString();
    ticket.status = 'active';
    return _ok(newMsg);
  },

  /** Admin: update ticket status. */
  async adminUpdateTicket(ticketId, data) {
    await _delay();
    const roleGuard = _requireRole('admin');
    if (roleGuard) return roleGuard;
    const ticket = MOCK.chatTickets.find((t) => t.id === ticketId);
    if (!ticket) return _err('NOT_FOUND', 'Ticket not found.');
    Object.assign(ticket, data);
    return _ok(ticket);
  },
};

const adverts = {
  /** Admin: list all adverts. */
  async adminList(opts = {}) {
    await _delay();
    const roleGuard = _requireRole('admin');
    if (roleGuard) return roleGuard;
    let list = [...MOCK.adverts];
    if (opts.status) list = list.filter((a) => a.status === opts.status);
    const { items, meta } = _paginate(list, opts.page, opts.perPage);
    return _ok(items, meta);
  },

  /** Admin: create advert. */
  async adminCreate(data) {
    await _delay(MOCK_SLOW_MS);
    const roleGuard = _requireRole('admin');
    if (roleGuard) return roleGuard;
    const newAdvert = {
      id: MOCK.adverts.length + 1,
      impressions: 0, clicks: 0,
      createdAt: new Date().toISOString(),
      ...data,
    };
    MOCK.adverts.push(newAdvert);
    return _ok(newAdvert);
  },

  /** Admin: update advert. */
  async adminUpdate(id, data) {
    await _delay();
    const roleGuard = _requireRole('admin');
    if (roleGuard) return roleGuard;
    const advert = MOCK.adverts.find((a) => a.id === id);
    if (!advert) return _err('NOT_FOUND', 'Advert not found.');
    Object.assign(advert, data);
    return _ok(advert);
  },

  /** Admin: delete advert. */
  async adminDelete(id) {
    await _delay();
    const roleGuard = _requireRole('admin');
    if (roleGuard) return roleGuard;
    const idx = MOCK.adverts.findIndex((a) => a.id === id);
    if (idx === -1) return _err('NOT_FOUND', 'Advert not found.');
    MOCK.adverts.splice(idx, 1);
    return _ok({ message: 'Advert deleted.' });
  },
};

const analytics = {
  /** Admin: get aggregate dashboard metrics. */
  async getMetrics() {
    await _delay();
    const roleGuard = _requireRole('admin');
    if (roleGuard) return roleGuard;
    return _ok(MOCK.adminMetrics);
  },

  /** Admin: get traffic data. */
  async getTraffic() {
    await _delay();
    const roleGuard = _requireRole('admin');
    if (roleGuard) return roleGuard;
    return _ok(MOCK.trafficData);
  },

  /**
   * Admin: get engagement heatmap data (per-LGA, per-day).
   * Returns a grid suitable for the heatmap chart component.
   */
  async getEngagementHeatmap() {
    await _delay();
    const roleGuard = _requireRole('admin');
    if (roleGuard) return roleGuard;
    // Generate mock heatmap data: 7 days × 20 LGAs
    const days = MOCK.trafficData.daily.map((d) => d.date);
    const heatmap = MOCK.lgas.slice(0, 10).map((lga) => ({
      lgaId: lga.id,
      lgaName: lga.name,
      values: days.map((date) => ({
        date,
        score: Math.floor(Math.random() * 1000) + 100,
      })),
    }));
    return _ok(heatmap);
  },
};

// ─── Unified Export ───────────────────────────────────────────────────────

/**
 * The single API object used across the entire application.
 * All data access goes through here — never use fetch() directly elsewhere.
 */
export const api = {
  auth,
  lgas,
  users,
  news,
  reels,
  trending,
  notifications,
  chat,
  adverts,
  analytics,
};