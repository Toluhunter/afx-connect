/**
 * AFX Connect — Component Library Index
 * ============================================================
 * Import everything from here. Never import component files
 * directly in pages — always go through this index.
 *
 * Usage:
 *   import { Button, Input, Modal, Table } from '../../components/index.js';
 *   import { WebLayout, AdminLayout }       from '../../components/index.js';
 *   import { StatCard, NewsCard, ReelCard } from '../../components/index.js';
 */

// ── Base Components ────────────────────────────────────────────────────────
export { Button }                               from './base/Button.js';
export { Input }                                from './base/Input.js';
export { Badge }                                from './base/Badge.js';
export { Modal }                                from './base/Modal.js';
export { Table }                                from './base/Table.js';
export { Card, StatCard, NewsCard, ReelCard }   from './base/Card.js';
export {
  ToastContainer,
  Avatar,
  Tabs,
  Toggle,
} from './base/UI.js';
export {
  OTPInput,
  Dropdown,
  FileUpload,
  ProgressBar,
  ChatBubble,
} from './base/Forms.js';

// ── Layout Components ──────────────────────────────────────────────────────
export { Sidebar, WebSidebar, AdminSidebar }    from './layout/Sidebar.js';
export { Topbar, WebTopbar, AdminTopbar }        from './layout/Topbar.js';
export { BaseLayout, WebLayout, AdminLayout }    from './layout/BaseLayout.js';

// ── CSS import map ─────────────────────────────────────────────────────────
// Each component's CSS is listed here for reference.
// These are loaded via <link> tags injected by the CSS loader utility,
// or imported in app.js via a CSS bundle.
//
// components/base/Button.css
// components/base/Input.css
// components/base/Badge.css
// components//base/Modal.css
// components/base/Table.css
// components/base/Card.css
// components/base/UI.css
// components/base/Forms.css
// components/layout/Sidebar.css
// components/layout/Topbar.css
// components/layout/BaseLayout.css
