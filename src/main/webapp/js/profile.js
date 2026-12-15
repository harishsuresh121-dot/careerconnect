/**
 * CareerConnect - Profile & Skill Management Module
 */
const Profile = {
  currentProfile: null,

  resolveAvatar(avatar) {
    const raw = typeof avatar === 'string' ? avatar.trim() : '';
    if (!raw) return 'images/default-avatar.png';
    if (/^(?:images\/)?avatar\d+\.png$/i.test(raw)) return 'images/default-avatar.png';
    if (raw.startsWith('http') || raw.startsWith('/') || raw.startsWith('data:')) return raw;
    return 'images/' + raw;
  },

  normalizeBanner(banner) {
    const raw = typeof banner === 'string' ? banner.trim() : '';
    if (!raw) return '';
    return /^(?:images\/)?banner\d+\.png$/i.test(raw) ? '' : raw;
  },

  async init(userId = null) {
    await this.loadProfileData(userId);
    this.setupEditProfileModal();
    this.setupSkillModal();
    this.setupAvatarUpload();
    this.setupBannerUpload();
  },

  async loadProfileData(userId = null) {
    const url = userId ? `/api/profile?userId=${userId}` : '/api/profile';
    try {
      const res = await fetch(url);
      const data = await res.json();
      if (data.success && data.profile) {
        const safeBanner = this.normalizeBanner(data.profile.bannerImage || data.profile.banner_image || '');
        const profile = Object.assign({}, data.profile, {
          bannerImage: safeBanner,
          banner_image: safeBanner
        });
        this.currentProfile = profile;
        this.renderProfile(profile, data.isSelf);
        this.loadUserPosts(profile.userId);
      } else {
        App.toast('Profile not found', 'error');
      }
    } catch (e) {
      console.error(e);
      App.toast('Error loading profile', 'error');
    }
  },

  renderProfile(p, isSelf) {
    const nameEl = document.getElementById('profileName');
    const headlineEl = document.getElementById('profileHeadline');
    const bioEl = document.getElementById('profileBio');
    const locEl = document.getElementById('profileLocation');
    const companyEl = document.getElementById('profileCompany');
    const eduEl = document.getElementById('profileEducation');
    const connCountEl = document.getElementById('profileConnCount');
    const avatarImg = document.getElementById('profileAvatarImg');
    const bannerHero = document.getElementById('profileBannerHero');

    if (nameEl) nameEl.textContent = p.name;
    if (headlineEl) headlineEl.textContent = p.headline || 'Professional at CareerConnect';
    if (bioEl) bioEl.textContent = p.bio || 'No bio added yet.';
    if (locEl) locEl.innerHTML = `<i class="fa-solid fa-location-dot"></i> ${p.location || 'Location not specified'}`;
    if (companyEl) companyEl.innerHTML = `<i class="fa-solid fa-building"></i> ${p.company || 'Company not specified'}`;
    if (eduEl) eduEl.innerHTML = `<i class="fa-solid fa-graduation-cap"></i> ${p.education || 'Education not specified'}`;
    if (connCountEl) connCountEl.textContent = `${p.connectionCount || 0} connections`;

    if (avatarImg) {
      avatarImg.src = this.resolveAvatar(p.image || p.avatar || '');
    }

    if (bannerHero) {
      const banner = this.normalizeBanner(p.bannerImage || p.banner_image || '');
      if (banner) {
        const bannerUrl = (banner.startsWith('http') || banner.startsWith('/') || banner.startsWith('data:')) ? banner : 'images/' + banner;
        bannerHero.style.backgroundImage = `url('${bannerUrl}')`;
        bannerHero.classList.add('has-cover');
      } else {
        bannerHero.style.backgroundImage = '';
        bannerHero.classList.remove('has-cover');
      }
    }

    // Render Skills
    const skillsGrid = document.getElementById('skillsGrid');
    if (skillsGrid) {
      if (p.skills && p.skills.length > 0) {
        skillsGrid.innerHTML = p.skills.map(s => `
          <div class="skill-chip">
            <span>${s.skillName}</span>
            <span class="endorse-count">${s.endorsements}</span>
            ${isSelf ? `<i class="fa-solid fa-xmark skill-delete-icon" data-id="${s.skillId}" title="Delete skill"></i>` : ''}
          </div>
        `).join('');

        if (isSelf) {
          skillsGrid.querySelectorAll('.skill-delete-icon').forEach(icon => {
            icon.addEventListener('click', async () => {
              const skillId = icon.getAttribute('data-id');
              if (confirm('Remove this skill?')) {
                const form = new URLSearchParams();
                form.append('skillId', skillId);
                await fetch('/api/skills/delete', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                  body: form.toString()
                });
                App.toast('Skill removed', 'success');
                await this.loadProfileData(p.userId);
              }
            });
          });
        }
      } else {
        skillsGrid.innerHTML = '<p style="color:var(--text-muted);font-size:13px;">No skills added yet.</p>';
      }
    }
  },

  async loadUserPosts(userId) {
    const stream = document.getElementById('userActivityStream');
    if (!stream) return;

    try {
      const res = await fetch(`/api/feed?userId=${userId}`);
      const data = await res.json();
      if (data.success && data.posts && data.posts.length > 0) {
        stream.innerHTML = data.posts.map(p => Feed.renderPostCard(p)).join('');
        Feed.attachPostEvents();
      } else {
        stream.innerHTML = '<p style="color:var(--text-muted);text-align:center;padding:24px;">No posts published yet.</p>';
      }
    } catch (e) {
      stream.innerHTML = '<p style="color:var(--danger);">Error loading posts.</p>';
    }
  },

  setupEditProfileModal() {
    const btn = document.getElementById('openEditProfileBtn');
    const modal = document.getElementById('editProfileModal');
    const closeBtn = document.getElementById('closeEditProfileBtn');
    const form = document.getElementById('editProfileForm');

    if (btn && modal) {
      btn.addEventListener('click', () => {
        if (!this.currentProfile) return;
        const p = this.currentProfile;
        document.getElementById('editName').value = p.name || '';
        document.getElementById('editHeadline').value = p.headline || '';
        document.getElementById('editBio').value = p.bio || '';
        document.getElementById('editLocation').value = p.location || '';
        document.getElementById('editCompany').value = p.company || '';
        document.getElementById('editEducation').value = p.education || '';
        document.getElementById('editPhone').value = p.phone || '';
        document.getElementById('editWebsite').value = p.website || '';
        modal.classList.add('show');
      });

      const detectBtn = document.getElementById('detectGpsLocationBtn');
      if (detectBtn) {
        detectBtn.addEventListener('click', () => {
          if (navigator.geolocation) {
            detectBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Detecting...';
            navigator.geolocation.getCurrentPosition(async (pos) => {
              const lat = pos.coords.latitude;
              const lon = pos.coords.longitude;
              try {
                const res = await fetch(`https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lon}&format=json`, {
                  headers: { 'Accept-Language': 'en' }
                });
                const d = await res.json();
                if (d && d.address) {
                  const city = d.address.city || d.address.town || d.address.village || 'Bengaluru';
                  const state = d.address.state || 'Karnataka';
                  const country = d.address.country || 'India';
                  const locStr = `${city}, ${state}, ${country}`;
                  document.getElementById('editLocation').value = locStr;
                  App.applyLocation(locStr);
                }
              } catch (err) {
                const locStr = `Lat ${lat.toFixed(2)}, Lon ${lon.toFixed(2)}`;
                document.getElementById('editLocation').value = locStr;
              } finally {
                detectBtn.innerHTML = '<i class="fa-solid fa-location-crosshairs"></i> Detect GPS';
              }
            }, (err) => {
              App.toast('Could not detect location. Please enter manually.', 'info');
              detectBtn.innerHTML = '<i class="fa-solid fa-location-crosshairs"></i> Detect GPS';
            }, { timeout: 10000 });
          } else {
            App.toast('Geolocation not supported.', 'error');
          }
        });
      }
    }

    if (closeBtn && modal) {
      closeBtn.addEventListener('click', () => modal.classList.remove('show'));
    }

    if (form) {
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const formData = new URLSearchParams(new FormData(form));
        try {
          const res = await fetch('/api/profile/update', {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: formData.toString()
          });
          const data = await res.json();
          if (data.success) {
            App.toast('Profile updated successfully!', 'success');
            modal.classList.remove('show');
            await this.loadProfileData(this.currentProfile.userId);

            const savedLocation = String(formData.get('location') || '').trim();
            if (savedLocation && App.currentUser) {
              App.currentLocation = savedLocation;
              App.currentUser.location = savedLocation;
              localStorage.setItem('cc_user_location', savedLocation);
              localStorage.setItem('cc_user', JSON.stringify(App.currentUser));
              document.dispatchEvent(new CustomEvent('cc:locationchange', { detail: { location: savedLocation } }));
            }

            App.renderNavbar();
          } else {
            App.toast(data.error || 'Failed to update profile', 'error');
          }
        } catch (e) {
          App.toast('Network error updating profile', 'error');
        }
      });
    }
  },

  setupSkillModal() {
    const btn = document.getElementById('openAddSkillBtn');
    const modal = document.getElementById('addSkillModal');
    const closeBtn = document.getElementById('closeAddSkillBtn');
    const form = document.getElementById('addSkillForm');

    if (btn && modal) {
      btn.addEventListener('click', () => modal.classList.add('show'));
    }
    if (closeBtn && modal) {
      closeBtn.addEventListener('click', () => modal.classList.remove('show'));
    }

    if (form) {
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const skillInput = document.getElementById('newSkillInput');
        if (!skillInput || !skillInput.value.trim()) return;

        const formData = new URLSearchParams();
        formData.append('skill', skillInput.value.trim());

        try {
          const res = await fetch('/api/skills/add', {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: formData.toString()
          });
          const data = await res.json();
          if (data.success) {
            App.toast('Skill added!', 'success');
            modal.classList.remove('show');
            skillInput.value = '';
            await this.loadProfileData(this.currentProfile.userId);
          } else {
            App.toast(data.error || 'Failed to add skill', 'error');
          }
        } catch (e) {
          App.toast('Network error adding skill', 'error');
        }
      });
    }
  },

  setupAvatarUpload() {
    const avatarInput = document.getElementById('avatarFileInput');
    if (avatarInput) {
      avatarInput.addEventListener('change', async () => {
        if (avatarInput.files.length === 0) return;
        const file = avatarInput.files[0];
        if (!file.type.startsWith('image/')) {
          App.toast('Please select an image file', 'error');
          avatarInput.value = '';
          return;
        }
        const formData = new FormData();
        formData.append('photo', file);

        App.toast('Uploading avatar...', 'info');
        try {
          const res = await fetch('/api/profile/avatar', {
            method: 'POST',
            body: formData
          });
          const data = await res.json();
          if (data.success) {
            App.toast('Avatar updated!', 'success');
            const avatarImg = document.getElementById('profileAvatarImg');
            if (avatarImg) avatarImg.src = data.imageUrl;
            if (this.currentProfile) this.currentProfile.image = data.imageUrl;
            if (App.currentUser) {
              App.currentUser.avatar = data.imageUrl;
              localStorage.setItem('cc_user', JSON.stringify(App.currentUser));
            }
            App.renderNavbar();
          } else {
            App.toast(data.error || 'Failed to upload photo', 'error');
          }
        } catch (e) {
          App.toast('Failed to upload image', 'error');
        } finally {
          avatarInput.value = '';
        }
      });
    }
  },

  setupBannerUpload() {
    const bannerInput = document.getElementById('bannerFileInput');
    if (bannerInput) {
      bannerInput.addEventListener('change', async () => {
        if (bannerInput.files.length === 0) return;
        const file = bannerInput.files[0];
        if (!file.type.startsWith('image/')) {
          App.toast('Please select an image file', 'error');
          bannerInput.value = '';
          return;
        }
        const formData = new FormData();
        formData.append('banner', file);

        App.toast('Uploading cover photo...', 'info');
        try {
          const res = await fetch('/api/profile/banner', {
            method: 'POST',
            body: formData
          });
          const data = await res.json();
          if (data.success) {
            App.toast('Cover photo updated!', 'success');
            const bannerHero = document.getElementById('profileBannerHero');
            if (bannerHero) {
              bannerHero.style.backgroundImage = `url('${data.imageUrl}')`;
              bannerHero.classList.add('has-cover');
            }
            if (this.currentProfile) this.currentProfile.bannerImage = data.imageUrl;
          } else {
            App.toast(data.error || 'Failed to upload cover photo', 'error');
          }
        } catch (e) {
          App.toast('Failed to upload image', 'error');
        } finally {
          bannerInput.value = '';
        }
      });
    }
  }
};
