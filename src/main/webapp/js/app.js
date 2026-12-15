/**
 * CareerConnect - Core Global Application Module with Location Access
 */
const App = {
  currentUser: null,
  currentLocation: localStorage.getItem('cc_user_location') || null,
  notifications: {
    items: [],
    invitations: [],
    messages: [],
    unreadCount: 0,
    loaded: false,
    loading: false
  },
  notificationPollTimer: null,
  notificationOutsideBound: false,

  resolveAvatar(avatar) {
    const raw = typeof avatar === 'string' ? avatar.trim() : '';
    if (!raw) return 'images/default-avatar.png';
    if (/^(?:images\/)?avatar\d+\.png$/i.test(raw)) return 'images/default-avatar.png';
    if (raw.startsWith('http') || raw.startsWith('/') || raw.startsWith('data:')) return raw;
    return 'images/' + raw;
  },

  escapeHtml(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  },

  hasValidLocation() {
    const raw = String(
      (this.currentUser && this.currentUser.location) || this.currentLocation || ''
    ).trim();
    if (!raw) return false;
    return !/^(location not set|location access|unknown)$/i.test(raw);
  },

  /**
   * Convert a server timestamp to the viewer's own time zone.
   */
  formatLocalTime(value, includeDate = false) {
    if (!value) return '';
    const date = value instanceof Date ? value : new Date(value);
    if (Number.isNaN(date.getTime())) return '';
    const time = date.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
    if (!includeDate) return time;
    const now = new Date();
    const sameDay =
      date.getFullYear() === now.getFullYear() &&
      date.getMonth() === now.getMonth() &&
      date.getDate() === now.getDate();
    if (sameDay) return time;
    const yesterday = new Date(now);
    yesterday.setDate(now.getDate() - 1);
    const isYesterday =
      date.getFullYear() === yesterday.getFullYear() &&
      date.getMonth() === yesterday.getMonth() &&
      date.getDate() === yesterday.getDate();
    if (isYesterday) return `Yesterday, ${time}`;
    return `${date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}, ${time}`;
  },

  formatNotificationTime(value) {
    if (!value) return '';
    const date = value instanceof Date ? value : new Date(value);
    if (Number.isNaN(date.getTime())) return '';
    const diffMinutes = Math.floor((Date.now() - date.getTime()) / 60000);
    if (diffMinutes < 1) return 'Just now';
    if (diffMinutes < 60) return `${diffMinutes}m ago`;
    if (diffMinutes < 24 * 60) return `${Math.floor(diffMinutes / 60)}h ago`;
    return this.formatLocalTime(date, true);
  },

  themeToggleMarkup() {
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    const label = isDark ? 'Switch to light mode' : 'Switch to dark mode';
    return `
      <button type="button" class="theme-toggle-btn" data-theme-toggle aria-label="${label}" title="${label}" aria-pressed="${isDark ? 'true' : 'false'}">
        <i class="fa-solid fa-moon theme-icon-moon" aria-hidden="true"></i>
        <i class="fa-solid fa-sun theme-icon-sun" aria-hidden="true"></i>
      </button>
    `;
  },

  attachThemeToggleEvents() {
    document.querySelectorAll('[data-theme-toggle]').forEach((btn) => {
      if (btn.dataset.themeBound) return;
      btn.dataset.themeBound = '1';
      btn.addEventListener('click', () => {
        if (window.CCTheme && typeof window.CCTheme.toggle === 'function') {
          window.CCTheme.toggle();
        } else {
          const root = document.documentElement;
          const next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
          root.setAttribute('data-theme', next);
          try {
            localStorage.setItem('cc_theme', next);
          } catch (e) {}
        }
        this.syncThemeToggleState();
      });
    });
    this.syncThemeToggleState();
  },

  syncThemeToggleState() {
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    const label = isDark ? 'Switch to light mode' : 'Switch to dark mode';
    document.querySelectorAll('[data-theme-toggle]').forEach((btn) => {
      btn.setAttribute('aria-label', label);
      btn.setAttribute('title', label);
      btn.setAttribute('aria-pressed', isDark ? 'true' : 'false');
    });
  },

  async init(options = { requireAuth: true }) {
    this.createToastContainer();
    await this.checkAuth(options.requireAuth);
    this.renderNavbar();
    this.setupGlobalEvents();
    if (options.requireAuth && this.currentUser) this.initLocationGate();
    if (typeof document !== 'undefined' && document.getElementById('navNotifBtn')) this.initNotifications();
  },

  async checkAuth(requireAuth = true) {
    try {
      const res = await fetch('/api/auth/current-user');
      const data = await res.json();
      if (data.success && data.user) {
        this.currentUser = data.user;
        localStorage.setItem('cc_user', JSON.stringify(data.user));
        this.currentLocation = data.user.location || null;
        if (this.currentLocation) {
          localStorage.setItem('cc_user_location', this.currentLocation);
        } else {
          localStorage.removeItem('cc_user_location');
        }
      } else {
        this.currentUser = null;
        this.currentLocation = null;
        localStorage.removeItem('cc_user');
        localStorage.removeItem('cc_user_location');
        if (requireAuth) {
          window.location.href = 'login.html';
        }
      }
    } catch (e) {
      if (requireAuth) {
        window.location.href = 'login.html';
      }
    }
  },

  renderNavbar() {
    const navEl = document.getElementById('navbar-root');
    if (!navEl) return;

    const currentPath = window.location.pathname;
    const currentPage = (currentPath.split('/').pop() || 'index.html').toLowerCase();
    const isPublicPage =
      currentPage === '' ||
      currentPage === 'index.html' ||
      currentPage === 'login.html' ||
      currentPage === 'register.html';
    const isAuth = !!this.currentUser && !isPublicPage;
    document.body.classList.toggle('has-auth-nav', isAuth);

    if (!isAuth) {
      navEl.innerHTML = `
        <header class="navbar">
          <div class="nav-container">
            <a href="index.html" class="nav-brand">
              <img src="images/logo.png" class="nav-logo-img" alt="CareerConnect" />
              <span class="nav-brand-title">CareerConnect</span>
            </a>
            <div class="public-nav-actions">
              ${this.themeToggleMarkup()}
              <a href="login.html" class="btn btn-outline btn-sm">Sign In</a>
              <a href="register.html" class="btn btn-primary btn-sm">Join Now</a>
            </div>
          </div>
        </header>
      `;
      this.attachLocationPillEvents();
      this.attachThemeToggleEvents();
      return;
    }

    const avatarSrc = this.resolveAvatar(this.currentUser.avatar);

    navEl.innerHTML = `
      <header class="navbar">
        <div class="nav-container">
          <a href="feed.html" class="nav-brand">
            <img src="images/logo.png" class="nav-logo-img" alt="CareerConnect" />
            <span class="nav-brand-title">CareerConnect</span>
          </a>

          <div class="nav-search">
            <i class="fa-solid fa-magnifying-glass nav-search-icon"></i>
            <input type="text" id="globalSearchInput" aria-label="Search people and skills" placeholder="Search your community" />
          </div>

          <div class="nav-location-wrap" style="display:flex;align-items:center;margin:0 8px;">
            ${this.renderLocationPill()}
          </div>

          <div class="nav-notif-wrap">
            ${this.notificationBellMarkup()}
            ${this.notificationDropdownMarkup()}
          </div>

          <nav>
            <ul class="nav-links">
              <li>
                <a href="feed.html" title="Home" class="nav-link ${currentPath.includes('feed') ? 'active' : ''}">
                  <i class="fa-solid fa-house"></i>
                  <span>Home</span>
                </a>
              </li>
              <li>
                <a href="network.html" title="My Network" class="nav-link ${currentPath.includes('network') ? 'active' : ''}">
                  <i class="fa-solid fa-user-group"></i>
                  <span>My Network</span>
                </a>
              </li>
              <li>
                <a href="jobs.html" title="Jobs" class="nav-link ${currentPath.includes('jobs') ? 'active' : ''}">
                  <i class="fa-solid fa-briefcase"></i>
                  <span>Jobs</span>
                </a>
              </li>
              <li>
                <a href="messages.html" title="Messaging" class="nav-link ${currentPath.includes('messages') ? 'active' : ''}">
                  <i class="fa-solid fa-comment-dots"></i>
                  <span>Messaging</span>
                </a>
              </li>
              <li class="nav-theme-item">${this.themeToggleMarkup()}</li>
              <li class="user-nav-dropdown">
                <button class="avatar-nav-btn" id="userMenuBtn" aria-label="Open account menu" aria-haspopup="true">
                  <img src="${avatarSrc}" class="avatar-img-sm" alt="${this.currentUser.name}" onerror="this.src='images/default-avatar.png'" />
                  <span class="nav-me-label">Me</span>
                  <i class="fa-solid fa-caret-down nav-me-caret" aria-hidden="true"></i>
                </button>
                <div class="nav-dropdown-menu" id="userMenuDropdown">
                  <div class="dropdown-user-header">
                    <img src="${avatarSrc}" class="avatar-img-sm" style="width:44px;height:44px;" alt="Avatar" onerror="this.src='images/default-avatar.png'" />
                    <div>
                      <div class="dropdown-user-name">${this.currentUser.name}</div>
                      <div class="dropdown-user-headline">${this.currentUser.headline || 'Professional'}</div>
                    </div>
                  </div>
                  <a href="profile.html" class="dropdown-item">
                    <i class="fa-solid fa-user"></i> View Profile
                  </a>
                  <a href="dashboard.html" class="dropdown-item">
                    <i class="fa-solid fa-gauge"></i> Quick Dashboard
                  </a>
                  <div class="dropdown-divider"></div>
                  <a href="#" id="logoutLink" class="dropdown-item" style="color:var(--danger);">
                    <i class="fa-solid fa-arrow-right-from-bracket"></i> Sign Out
                  </a>
                </div>
              </li>
            </ul>
          </nav>
        </div>
      </header>
    `;

    this.attachLocationPillEvents();
    this.attachThemeToggleEvents();
    this.attachNotificationEvents();

    // Dropdown toggle
    const menuBtn = document.getElementById('userMenuBtn');
    const menuDropdown = document.getElementById('userMenuDropdown');
    if (menuBtn && menuDropdown) {
      menuBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        const notifDropdown = document.getElementById('navNotifDropdown');
        if (notifDropdown) notifDropdown.classList.remove('show');
        menuDropdown.classList.toggle('show');
      });
      document.addEventListener('click', () => {
        menuDropdown.classList.remove('show');
      });
    }

    // Logout Link
    const logoutLink = document.getElementById('logoutLink');
    if (logoutLink) {
      logoutLink.addEventListener('click', async (e) => {
        e.preventDefault();
        await fetch('/api/auth/logout');
        localStorage.removeItem('cc_user');
        localStorage.removeItem('cc_user_location');
        sessionStorage.removeItem('cc_loc_skipped');
        window.location.href = 'login.html';
      });
    }

    // Global Search
    const searchInput = document.getElementById('globalSearchInput');
    if (searchInput) {
      searchInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && searchInput.value.trim()) {
          window.location.href = `search.html?q=${encodeURIComponent(searchInput.value.trim())}`;
        }
      });
    }
  },

  renderLocationPill() {
    const hasLoc = this.hasValidLocation();
    const displayLoc = String(
      this.currentLocation || (this.currentUser && this.currentUser.location) || 'Location Access'
    ).trim();
    const loc = hasLoc ? displayLoc : 'Location Access';
    return `
      <button type="button" class="btn btn-outline btn-sm" id="navLocationBtn" style="display:inline-flex;align-items:center;gap:6px;font-size:12px;padding:4px 10px;border-radius:var(--radius-pill);white-space:nowrap;flex-shrink:0;background:${hasLoc ? 'var(--primary-light)' : 'var(--bg-input)'};border-color:${hasLoc ? 'var(--primary)' : 'var(--border-color)'};color:${hasLoc ? 'var(--primary)' : 'var(--text-secondary)'};cursor:pointer;" title="Click to update GPS location">
        <i class="fa-solid fa-location-dot" style="color:${hasLoc ? 'var(--primary)' : 'var(--warning)'};"></i>
        <span id="navLocationLabel" style="white-space:nowrap;">${loc.length > 22 ? loc.substring(0, 20) + '...' : loc}</span>
      </button>
    `;
  },

  attachLocationPillEvents() {
    const btn = document.getElementById('navLocationBtn');
    if (btn) {
      btn.addEventListener('click', () => {
        this.openLocationModal(true);
      });
    }
  },

  /* ====================================================================
     NOTIFICATIONS (connection requests + messages)
     ==================================================================== */

  notificationBellMarkup() {
    const count = Number(this.notifications.unreadCount || 0);
    const badge = count
      ? `<span class="nav-notif-badge" id="navNotifBadge">${count > 9 ? '9+' : count}</span>`
      : '<span class="nav-notif-badge" id="navNotifBadge" hidden>0</span>';
    return `
      <button type="button" class="nav-notif-btn" id="navNotifBtn" aria-label="Open notifications" aria-haspopup="true" aria-expanded="false" title="Notifications">
        <i class="fa-regular fa-bell" aria-hidden="true"></i>
        ${badge}
      </button>
    `;
  },

  notificationDropdownMarkup() {
    return `
      <div class="nav-notif-dropdown" id="navNotifDropdown" role="menu" aria-label="Notifications">
        <div class="nav-notif-head">
          <span>Notifications</span>
          <button type="button" class="nav-notif-refresh" id="navNotifRefresh" aria-label="Refresh notifications" title="Refresh">
            <i class="fa-solid fa-rotate" aria-hidden="true"></i>
          </button>
        </div>
        <div class="nav-notif-list" id="navNotifList">${this.notificationListMarkup()}</div>
        <div class="nav-notif-foot"><a href="network.html">View your network</a></div>
      </div>
    `;
  },

  notificationListMarkup() {
    if (this.notifications.loading && !this.notifications.loaded) {
      return '<div class="nav-notif-empty"><i class="fa-solid fa-spinner fa-spin"></i><span>Loading notifications…</span></div>';
    }
    if (this.notifications.error) {
      return '<div class="nav-notif-empty"><i class="fa-solid fa-triangle-exclamation"></i><span>Could not load notifications.</span></div>';
    }

    const invitations = this.notifications.invitations || [];
    const messages = this.notifications.messages || [];
    if (!invitations.length && !messages.length) {
      return '<div class="nav-notif-empty"><i class="fa-regular fa-circle-check"></i><span>You\'re all caught up.</span></div>';
    }

    const items = [];
    invitations.forEach((inv) => {
      const avatar = this.resolveAvatar(inv.avatar);
      const name = this.escapeHtml(inv.name);
      const headline = inv.headline
        ? `<div class="notif-sub">${this.escapeHtml(inv.headline)}</div>`
        : '';
      const time = inv.sentAt ? `<div class="notif-meta">${this.escapeHtml(this.formatNotificationTime(inv.sentAt))}</div>` : '';
      items.push(`
        <div class="notif-item">
          <img src="${avatar}" class="notif-avatar" alt="${name}" onerror="this.src='images/default-avatar.png'" />
          <div class="notif-copy">
            <div class="notif-title"><strong>${name}</strong> sent you a connection request</div>
            ${headline}
            ${time}
            <div class="notif-actions">
              <a href="user_profile.html?userId=${Number(inv.userId) || 0}" class="notif-link">View profile</a>
              <button type="button" class="btn btn-primary btn-sm notif-accept-btn" data-id="${Number(inv.connectionId) || 0}" data-name="${name}">Accept</button>
            </div>
          </div>
        </div>
      `);
    });

    messages.forEach((msg) => {
      const avatar = this.resolveAvatar(msg.avatar);
      const name = this.escapeHtml(msg.name);
      const preview = this.escapeHtml(msg.preview || 'New message');
      const unread = Number(msg.unreadCount || 0);
      const unreadLabel = unread > 0 ? ` · ${unread} new` : '';
      const time = this.escapeHtml(this.formatNotificationTime(msg.sentAt));
      items.push(`
        <a class="notif-item notif-message" href="messages.html?receiverId=${Number(msg.userId) || 0}">
          <img src="${avatar}" class="notif-avatar" alt="${name}" onerror="this.src='images/default-avatar.png'" />
          <div class="notif-copy">
            <div class="notif-title"><strong>${name}</strong> sent you a message</div>
            <div class="notif-sub">${preview}</div>
            <div class="notif-meta">${time}${unreadLabel}</div>
          </div>
        </a>
      `);
    });

    return items.join('');
  },

  attachNotificationEvents() {
    const btn = document.getElementById('navNotifBtn');
    const dropdown = document.getElementById('navNotifDropdown');

    if (btn && !btn.dataset.notifBound) {
      btn.dataset.notifBound = '1';
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (!dropdown) return;
        const userMenu = document.getElementById('userMenuDropdown');
        if (userMenu) userMenu.classList.remove('show');
        const open = !dropdown.classList.contains('show');
        dropdown.classList.toggle('show', open);
        btn.setAttribute('aria-expanded', open ? 'true' : 'false');
        if (open) this.loadNotifications();
      });
    }

    const refreshBtn = document.getElementById('navNotifRefresh');
    if (refreshBtn && !refreshBtn.dataset.notifBound) {
      refreshBtn.dataset.notifBound = '1';
      refreshBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.loadNotifications();
      });
    }

    if (dropdown && !dropdown.dataset.notifBound) {
      dropdown.dataset.notifBound = '1';
      dropdown.addEventListener('click', (e) => {
        e.stopPropagation();
        const acceptBtn = e.target.closest ? e.target.closest('.notif-accept-btn') : null;
        if (acceptBtn) this.acceptNotificationInvitation(acceptBtn);
      });
    }

    if (!this.notificationOutsideBound) {
      this.notificationOutsideBound = true;
      document.addEventListener('click', () => {
        const openDropdown = document.getElementById('navNotifDropdown');
        if (openDropdown) openDropdown.classList.remove('show');
        const openBtn = document.getElementById('navNotifBtn');
        if (openBtn) openBtn.setAttribute('aria-expanded', 'false');
      });
    }
  },

  initNotifications() {
    this.attachNotificationEvents();
    if (!this.notifications.loaded) this.loadNotifications();
    if (!this.notificationPollTimer) {
      this.notificationPollTimer = setInterval(() => this.loadNotifications(true), 30000);
    }
  },

  updateNotificationUI() {
    const badge = document.getElementById('navNotifBadge');
    if (badge) {
      const count = Number(this.notifications.unreadCount || 0);
      badge.textContent = count > 9 ? '9+' : String(count);
      badge.hidden = count <= 0;
    }
    const btn = document.getElementById('navNotifBtn');
    if (btn) {
      btn.setAttribute(
        'aria-label',
        this.notifications.unreadCount
          ? `Open notifications, ${this.notifications.unreadCount} new`
          : 'Open notifications'
      );
    }
    const list = document.getElementById('navNotifList');
    if (list) list.innerHTML = this.notificationListMarkup();
  },

  async loadNotifications(silent = false) {
    if (this.notifications.loading) return;
    this.notifications.loading = true;
    if (!silent) this.updateNotificationUI();
    try {
      const res = await fetch('/api/notifications');
      const data = await res.json();
      if (data.success) {
        this.notifications.invitations = data.invitations || [];
        this.notifications.messages = data.messages || [];
        this.notifications.unreadCount = Number(data.unreadCount || 0);
        this.notifications.loaded = true;
        this.notifications.error = false;
      } else {
        throw new Error(data.error || 'Failed to load notifications');
      }
    } catch (e) {
      console.warn('Notifications unavailable:', e);
      this.notifications.error = true;
    } finally {
      this.notifications.loading = false;
      this.updateNotificationUI();
    }
  },

  async acceptNotificationInvitation(btn) {
    const connectionId = btn.getAttribute('data-id');
    if (!connectionId) return;
    btn.disabled = true;
    const original = btn.textContent;
    btn.textContent = 'Accepting…';
    try {
      const form = new URLSearchParams();
      form.append('connectionId', connectionId);
      const res = await fetch('/api/network/accept', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: form.toString()
      });
      const data = await res.json();
      if (data.success) {
        this.toast('Connection request accepted!', 'success');
        await this.loadNotifications();
        if (typeof Network !== 'undefined' && Network.loadInvitations) {
          Network.loadInvitations();
          Network.loadConnections();
        }
      } else {
        this.toast(data.error || 'Could not accept request', 'error');
        btn.disabled = false;
        btn.textContent = original;
      }
    } catch (e) {
      this.toast('Could not accept request', 'error');
      btn.disabled = false;
      btn.textContent = original;
    }
  },

  /* ====================================================================
     LOCATION ACCESS & GATEWAY LOGIC
     ==================================================================== */

  initLocationGate() {
    // If location is not set yet, trigger the location permission prompt to continue
    if (!this.hasValidLocation() && !sessionStorage.getItem('cc_loc_skipped')) {
      setTimeout(() => {
        this.openLocationModal(false);
      }, 500);
    }
  },

  openLocationModal(isManual = false) {
    let modal = document.getElementById('locationGateModal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'locationGateModal';
      modal.className = 'modal-backdrop';
      modal.innerHTML = `
        <div class="modal-card" style="max-width: 480px; text-align: center; border-radius: var(--radius-lg); padding: 28px 24px;">
          <div style="width:68px;height:68px;border-radius:50%;background:var(--primary-light);color:var(--primary);display:flex;align-items:center;justify-content:center;margin:0 auto 16px;font-size:32px;box-shadow:0 0 0 8px rgba(20,92,79,.06);">
            <i class="fa-solid fa-map-location-dot"></i>
          </div>
          <h2 style="font-size:20px;font-weight:800;color:var(--text-main);margin-bottom:8px;">
            Allow Location Access
          </h2>
          <p style="font-size:13.5px;color:var(--text-secondary);line-height:1.5;margin-bottom:20px;">
            CareerConnect uses your location to connect you with nearby professionals, verify localized job openings, and deliver regional tech community insights.
          </p>

          <div id="locStatusMsg" style="display:none;font-size:13px;padding:10px;border-radius:var(--radius-sm);margin-bottom:14px;background:var(--secondary-light);color:var(--secondary);"></div>

          <div style="display:flex;flex-direction:column;gap:10px;">
            <button type="button" class="btn btn-primary btn-lg" id="allowLocationGpsBtn" style="display:flex;align-items:center;justify-content:center;gap:8px;">
              <i class="fa-solid fa-location-crosshairs"></i> Fetch My Current Location
            </button>

            <div style="display:flex;align-items:center;gap:8px;margin:8px 0;color:var(--text-muted);font-size:12px;">
              <span style="flex:1;height:1px;background:var(--border-subtle);"></span>
              <span>OR ENTER CITY</span>
              <span style="flex:1;height:1px;background:var(--border-subtle);"></span>
            </div>

            <div style="display:flex;gap:8px;">
              <input type="text" id="manualCityInput" class="form-control" placeholder="e.g. Bengaluru, India or Chennai, India" />
              <button type="button" class="btn btn-outline" id="saveManualLocBtn">Save</button>
            </div>

            <button type="button" class="btn btn-secondary btn-sm" id="skipLocBtn" style="margin-top:6px;background:none;border:none;color:var(--text-muted);text-decoration:underline;">
              Continue without location
            </button>
          </div>
        </div>
      `;
      document.body.appendChild(modal);

      // Bind events
      const gpsBtn = modal.querySelector('#allowLocationGpsBtn');
      const manualBtn = modal.querySelector('#saveManualLocBtn');
      const manualInput = modal.querySelector('#manualCityInput');
      const skipBtn = modal.querySelector('#skipLocBtn');

      gpsBtn.addEventListener('click', () => this.requestGpsLocation(modal, gpsBtn));
      manualBtn.addEventListener('click', () => {
        const val = manualInput.value.trim();
        if (val) {
          this.applyLocation(val, modal);
        } else {
          this.toast('Please enter a valid city or region', 'error');
        }
      });
      skipBtn.addEventListener('click', () => {
        sessionStorage.setItem('cc_loc_skipped', 'true');
        modal.classList.remove('show');
      });
    }

    modal.classList.add('show');
  },

  async requestGpsLocation(modal, btn) {
    if (!navigator.geolocation) {
      this.toast('Geolocation is not supported by your browser.', 'error');
      return;
    }

    btn.disabled = true;
    btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Requesting GPS Access...';

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lon = pos.coords.longitude;

        btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Resolving City & State...';

        let resolvedLocation = null;

        try {
          // 1. Try Reverse Geocoding with OpenStreetMap Nominatim
          const res = await fetch(`https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lon}&format=json`, {
            headers: { 'Accept-Language': 'en' }
          });
          const data = await res.json();
          if (data && data.address) {
            const addr = data.address;
            const city = addr.city || addr.town || addr.village || addr.suburb || addr.county || 'Bengaluru';
            const state = addr.state || 'Karnataka';
            const country = addr.country || 'India';
            resolvedLocation = `${city}, ${state}, ${country}`;
          }
        } catch (e) {
          console.warn('Geocoding API network notice, using coordinate resolver:', e);
        }

        // 2. Coordinate fallback if external API is rate-limited or blocked
        if (!resolvedLocation) {
          resolvedLocation = `Lat ${lat.toFixed(2)}, Lon ${lon.toFixed(2)}`;
        }

        this.applyLocation(resolvedLocation, modal);
        btn.disabled = false;
        btn.innerHTML = '<i class="fa-solid fa-location-crosshairs"></i> Fetch My Current Location';
      },
      (err) => {
        console.error('Geolocation permission error:', err);
        btn.disabled = false;
        btn.innerHTML = '<i class="fa-solid fa-location-crosshairs"></i> Fetch My Current Location';

        // Auto fallback detection via IP if GPS permission was denied
        this.fetchLocationByIp(modal);
      },
      { timeout: 10000, enableHighAccuracy: true }
    );
  },

  async fetchLocationByIp(modal) {
    this.toast('GPS denied or timed out. Detecting approximate location via IP...', 'info');
    try {
      const res = await fetch('https://ipapi.co/json/');
      const data = await res.json();
      if (data && data.city) {
        const loc = `${data.city}, ${data.region || ''}, ${data.country_name || 'India'}`;
        this.applyLocation(loc, modal);
      } else {
        this.toast('Please enter your city manually to continue.', 'info');
      }
    } catch (e) {
      this.toast('Please enter your city manually.', 'info');
    }
  },

  async applyLocation(locationStr, modal = null) {
    this.currentLocation = locationStr;
    localStorage.setItem('cc_user_location', locationStr);
    sessionStorage.removeItem('cc_loc_skipped');
    if (this.currentUser) {
      this.currentUser.location = locationStr;
      localStorage.setItem('cc_user', JSON.stringify(this.currentUser));
    }

    if (modal) {
      const msg = modal.querySelector('#locStatusMsg');
      if (msg) {
        msg.style.display = 'block';
        msg.innerHTML = `<i class="fa-solid fa-circle-check"></i> Location set to: <strong>${locationStr}</strong>`;
      }
      setTimeout(() => {
        modal.classList.remove('show');
      }, 700);
    }

    // Persist to backend Oracle Database if logged in
    if (this.currentUser) {
      try {
        const form = new URLSearchParams();
        form.append('location', locationStr);
        await fetch('/api/profile/location', {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: form.toString()
        });
      } catch (e) {
        console.error('Error saving location to database:', e);
      }
    }

    // Re-render navbar location indicator
    this.renderNavbar();
    this.toast(`Location set: ${locationStr}`, 'success');
    document.dispatchEvent(new CustomEvent('cc:locationchange', { detail: { location: locationStr } }));

    // Auto-update location inputs on the current page if they exist
    const editLocInput = document.getElementById('editLocation');
    if (editLocInput) editLocInput.value = locationStr;

    const jobLocInput = document.getElementById('jobLocInput');
    if (jobLocInput && !jobLocInput.value) jobLocInput.value = locationStr.split(',')[0].trim();
  },

  setupGlobalEvents() {
    // Escape key closes modals
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        document.querySelectorAll('.modal-backdrop.show').forEach(m => m.classList.remove('show'));
      }
    });
  },

  createToastContainer() {
    if (!document.getElementById('toast-container')) {
      const el = document.createElement('div');
      el.id = 'toast-container';
      document.body.appendChild(el);
    }
  },

  toast(message, type = 'info') {
    const container = document.getElementById('toast-container');
    if (!container) return;

    const t = document.createElement('div');
    t.className = `toast ${type}`;
    let icon = 'fa-info-circle';
    if (type === 'success') icon = 'fa-circle-check';
    if (type === 'error') icon = 'fa-triangle-exclamation';

    t.innerHTML = `<i class="fa-solid ${icon}"></i> <span>${message}</span>`;
    container.appendChild(t);

    setTimeout(() => {
      t.style.opacity = '0';
      t.style.transform = 'translateY(10px)';
      t.style.transition = '0.3s ease';
      setTimeout(() => t.remove(), 300);
    }, 3500);
  }
};
