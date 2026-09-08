/**
 * CareerConnect - Core Global Application Module with Location Access
 */
const App = {
  currentUser: null,
  currentLocation: localStorage.getItem('cc_user_location') || null,

  async init(options = { requireAuth: true }) {
    this.createToastContainer();
    await this.checkAuth(options.requireAuth);
    this.renderNavbar();
    this.setupGlobalEvents();
    this.initLocationGate();
  },

  async checkAuth(requireAuth = true) {
    try {
      const res = await fetch('/api/auth/current-user');
      const data = await res.json();
      if (data.success && data.user) {
        this.currentUser = data.user;
        localStorage.setItem('cc_user', JSON.stringify(data.user));
        if (data.user.location && !this.currentLocation) {
          this.currentLocation = data.user.location;
          localStorage.setItem('cc_user_location', data.user.location);
        }
      } else {
        this.currentUser = null;
        localStorage.removeItem('cc_user');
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
    const isAuth = !!this.currentUser;

    if (!isAuth) {
      navEl.innerHTML = `
        <header class="navbar">
          <div class="nav-container">
            <a href="index.html" class="nav-brand">
              <div class="nav-logo-icon">CC</div>
              <span class="nav-brand-title">CareerConnect</span>
            </a>
            <div style="display:flex;gap:12px;align-items:center;">
              ${this.renderLocationPill()}
              <a href="login.html" class="btn btn-outline btn-sm">Sign In</a>
              <a href="register.html" class="btn btn-primary btn-sm">Join Now</a>
            </div>
          </div>
        </header>
      `;
      this.attachLocationPillEvents();
      return;
    }

    const avatarSrc = this.currentUser.avatar && this.currentUser.avatar.trim() !== '' 
      ? (this.currentUser.avatar.startsWith('http') ? this.currentUser.avatar : 'images/' + this.currentUser.avatar)
      : 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80';

    navEl.innerHTML = `
      <header class="navbar">
        <div class="nav-container">
          <a href="feed.html" class="nav-brand">
            <div class="nav-logo-icon">CC</div>
            <span class="nav-brand-title">CareerConnect</span>
          </a>

          <div class="nav-search">
            <i class="fa-solid fa-magnifying-glass nav-search-icon"></i>
            <input type="text" id="globalSearchInput" placeholder="Search people, skills, jobs..." />
          </div>

          <div class="nav-location-wrap" style="display:flex;align-items:center;margin:0 8px;">
            ${this.renderLocationPill()}
          </div>

          <nav>
            <ul class="nav-links">
              <li>
                <a href="feed.html" class="nav-link ${currentPath.includes('feed') ? 'active' : ''}">
                  <i class="fa-solid fa-house"></i>
                  <span>Home</span>
                </a>
              </li>
              <li>
                <a href="network.html" class="nav-link ${currentPath.includes('network') ? 'active' : ''}">
                  <i class="fa-solid fa-user-group"></i>
                  <span>My Network</span>
                </a>
              </li>
              <li>
                <a href="jobs.html" class="nav-link ${currentPath.includes('jobs') ? 'active' : ''}">
                  <i class="fa-solid fa-briefcase"></i>
                  <span>Jobs</span>
                </a>
              </li>
              <li>
                <a href="messages.html" class="nav-link ${currentPath.includes('messages') ? 'active' : ''}">
                  <i class="fa-solid fa-comment-dots"></i>
                  <span>Messaging</span>
                </a>
              </li>
              <li class="user-nav-dropdown">
                <button class="avatar-nav-btn" id="userMenuBtn">
                  <img src="${avatarSrc}" class="avatar-img-sm" alt="${this.currentUser.name}" onerror="this.src='https://via.placeholder.com/40?text=User'" />
                  <span style="font-size:12px;font-weight:600;">Me <i class="fa-solid fa-caret-down" style="font-size:10px;"></i></span>
                </button>
                <div class="nav-dropdown-menu" id="userMenuDropdown">
                  <div class="dropdown-user-header">
                    <img src="${avatarSrc}" class="avatar-img-sm" style="width:44px;height:44px;" alt="Avatar" onerror="this.src='https://via.placeholder.com/40?text=User'" />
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

    // Dropdown toggle
    const menuBtn = document.getElementById('userMenuBtn');
    const menuDropdown = document.getElementById('userMenuDropdown');
    if (menuBtn && menuDropdown) {
      menuBtn.addEventListener('click', (e) => {
        e.stopPropagation();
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
    const loc = this.currentLocation || 'Location Access';
    const hasLoc = !!this.currentLocation;
    return `
      <button type="button" class="btn btn-outline btn-sm" id="navLocationBtn" style="display:inline-flex;align-items:center;gap:6px;font-size:12px;padding:4px 10px;border-radius:var(--radius-pill);background:${hasLoc ? '#eef7ff' : '#f8fafc'};border-color:${hasLoc ? 'var(--primary)' : 'var(--border-color)'};color:${hasLoc ? 'var(--primary)' : 'var(--text-secondary)'};cursor:pointer;" title="Click to update GPS location">
        <i class="fa-solid fa-location-dot" style="color:${hasLoc ? '#0a66c2' : '#dc2626'};"></i>
        <span id="navLocationLabel">${loc.length > 22 ? loc.substring(0, 20) + '...' : loc}</span>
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
     LOCATION ACCESS & GATEWAY LOGIC
     ==================================================================== */

  initLocationGate() {
    // If location is not set yet, trigger the location permission prompt to continue
    if (!this.currentLocation && !sessionStorage.getItem('cc_loc_skipped')) {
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
          <div style="width:68px;height:68px;border-radius:50%;background:#e0f2fe;color:#0284c7;display:flex;align-items:center;justify-content:center;margin:0 auto 16px;font-size:32px;">
            <i class="fa-solid fa-map-location-dot"></i>
          </div>
          <h2 style="font-size:20px;font-weight:800;color:var(--text-main);margin-bottom:8px;">
            Allow Location Access
          </h2>
          <p style="font-size:13.5px;color:var(--text-secondary);line-height:1.5;margin-bottom:20px;">
            CareerConnect uses your location to connect you with nearby professionals, verify localized job openings, and deliver regional tech community insights.
          </p>

          <div id="locStatusMsg" style="display:none;font-size:13px;padding:10px;border-radius:var(--radius-sm);margin-bottom:14px;background:#f0fdf4;color:#166534;"></div>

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
