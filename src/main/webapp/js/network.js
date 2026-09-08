/**
 * CareerConnect - My Network & Connections Module
 */
const Network = {
  async init() {
    await this.loadInvitations();
    await this.loadConnections();
    await this.loadRecommendations();
  },

  async loadInvitations() {
    const container = document.getElementById('invitationsList');
    if (!container) return;

    try {
      const res = await fetch('/api/network/invitations');
      const data = await res.json();

      if (data.success && data.invitations && data.invitations.length > 0) {
        document.getElementById('invitationsSection').style.display = 'block';
        container.innerHTML = data.invitations.map(inv => {
          const avatar = inv.otherUserAvatar && inv.otherUserAvatar.trim() !== ''
            ? (inv.otherUserAvatar.startsWith('http') ? inv.otherUserAvatar : 'images/' + inv.otherUserAvatar)
            : 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80';

          return `
            <div class="invitation-item" id="inv-${inv.connectionId}">
              <div class="invitation-info">
                <a href="user_profile.html?userId=${inv.otherUserId}">
                  <img src="${avatar}" class="avatar-img-sm" style="width:48px;height:48px;" alt="${inv.otherUserName}" />
                </a>
                <div>
                  <a href="user_profile.html?userId=${inv.otherUserId}" style="font-weight:700;color:var(--text-main);text-decoration:none;">${inv.otherUserName}</a>
                  <div style="font-size:12px;color:var(--text-secondary);">${inv.otherUserHeadline || 'Professional'}</div>
                </div>
              </div>
              <div class="invitation-actions">
                <button class="btn btn-outline btn-sm reject-inv-btn" data-id="${inv.connectionId}">Ignore</button>
                <button class="btn btn-primary btn-sm accept-inv-btn" data-id="${inv.connectionId}">Accept</button>
              </div>
            </div>
          `;
        }).join('');

        this.attachInvitationEvents();
      } else {
        const sec = document.getElementById('invitationsSection');
        if (sec) sec.style.display = 'none';
      }
    } catch (e) {
      console.error(e);
    }
  },

  attachInvitationEvents() {
    document.querySelectorAll('.accept-inv-btn').forEach(btn => {
      btn.addEventListener('click', async () => {
        const cid = btn.getAttribute('data-id');
        const form = new URLSearchParams();
        form.append('connectionId', cid);
        const res = await fetch('/api/network/accept', {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: form.toString()
        });
        const data = await res.json();
        if (data.success) {
          App.toast('Invitation accepted!', 'success');
          document.getElementById(`inv-${cid}`).remove();
          await this.loadConnections();
        }
      });
    });

    document.querySelectorAll('.reject-inv-btn').forEach(btn => {
      btn.addEventListener('click', async () => {
        const cid = btn.getAttribute('data-id');
        const form = new URLSearchParams();
        form.append('connectionId', cid);
        await fetch('/api/network/reject', {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: form.toString()
        });
        App.toast('Invitation removed', 'info');
        document.getElementById(`inv-${cid}`).remove();
      });
    });
  },

  async loadConnections() {
    const container = document.getElementById('connectionsGrid');
    if (!container) return;

    try {
      const res = await fetch('/api/network/connections');
      const data = await res.json();

      const countEl = document.getElementById('connectionsCount');
      if (countEl) countEl.textContent = (data.connections ? data.connections.length : 0);

      if (data.success && data.connections && data.connections.length > 0) {
        container.innerHTML = data.connections.map(c => {
          const avatar = c.otherUserAvatar && c.otherUserAvatar.trim() !== ''
            ? (c.otherUserAvatar.startsWith('http') ? c.otherUserAvatar : 'images/' + c.otherUserAvatar)
            : 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80';

          return `
            <div class="network-user-card">
              <div class="network-card-banner"></div>
              <div class="network-avatar-wrap">
                <a href="user_profile.html?userId=${c.otherUserId}">
                  <img src="${avatar}" class="network-avatar-img" alt="${c.otherUserName}" onerror="this.src='https://via.placeholder.com/64?text=User'" />
                </a>
              </div>
              <div class="network-card-body">
                <div>
                  <a href="user_profile.html?userId=${c.otherUserId}" class="network-user-name">${c.otherUserName}</a>
                  <div class="network-user-headline">${c.otherUserHeadline || 'Professional'}</div>
                </div>
                <a href="messages.html?receiverId=${c.otherUserId}" class="btn btn-outline btn-sm network-action-btn">
                  <i class="fa-solid fa-paper-plane"></i> Message
                </a>
              </div>
            </div>
          `;
        }).join('');
      } else {
        container.innerHTML = '<p style="color:var(--text-muted);grid-column:1/-1;text-align:center;padding:24px;">No connections yet. Check out people you may know below!</p>';
      }
    } catch (e) {
      container.innerHTML = '<p style="color:var(--danger);grid-column:1/-1;">Error loading connections.</p>';
    }
  },

  async loadRecommendations() {
    const container = document.getElementById('recommendationsGrid');
    if (!container) return;

    try {
      const res = await fetch('/api/network/recommendations');
      const data = await res.json();

      if (data.success && data.recommendations && data.recommendations.length > 0) {
        container.innerHTML = data.recommendations.map(u => {
          const avatar = u.avatar && u.avatar.trim() !== ''
            ? (u.avatar.startsWith('http') ? u.avatar : 'images/' + u.avatar)
            : 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80';

          return `
            <div class="network-user-card" id="rec-${u.userId}">
              <div class="network-card-banner"></div>
              <div class="network-avatar-wrap">
                <a href="user_profile.html?userId=${u.userId}">
                  <img src="${avatar}" class="network-avatar-img" alt="${u.name}" onerror="this.src='https://via.placeholder.com/64?text=User'" />
                </a>
              </div>
              <div class="network-card-body">
                <div>
                  <a href="user_profile.html?userId=${u.userId}" class="network-user-name">${u.name}</a>
                  <div class="network-user-headline">${u.headline || 'Professional'}</div>
                  <div style="font-size:11px;color:var(--text-muted);margin-top:2px;">${u.location || ''}</div>
                </div>
                <button class="btn btn-primary btn-sm network-action-btn connect-btn" data-id="${u.userId}">
                  <i class="fa-solid fa-user-plus"></i> Connect
                </button>
              </div>
            </div>
          `;
        }).join('');

        this.attachConnectEvents();
      } else {
        container.innerHTML = '<p style="color:var(--text-muted);grid-column:1/-1;text-align:center;padding:24px;">No new recommendations at this time.</p>';
      }
    } catch (e) {
      container.innerHTML = '<p style="color:var(--danger);grid-column:1/-1;">Error loading recommendations.</p>';
    }
  },

  attachConnectEvents() {
    document.querySelectorAll('.connect-btn').forEach(btn => {
      btn.addEventListener('click', async () => {
        const uid = btn.getAttribute('data-id');
        btn.disabled = true;
        btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Connecting...';

        const form = new URLSearchParams();
        form.append('userId', uid);
        const res = await fetch('/api/network/connect', {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: form.toString()
        });
        const data = await res.json();
        if (data.success) {
          App.toast('Connection request sent!', 'success');
          btn.innerHTML = '<i class="fa-solid fa-clock"></i> Pending';
          btn.classList.replace('btn-primary', 'btn-secondary');
        } else {
          App.toast(data.error || 'Failed to send request', 'error');
          btn.disabled = false;
          btn.innerHTML = '<i class="fa-solid fa-user-plus"></i> Connect';
        }
      });
    });
  }
};
