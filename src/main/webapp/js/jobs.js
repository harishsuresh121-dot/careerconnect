/**
 * CareerConnect - Jobs & Application Tracker Module
 */
const Jobs = {
  allJobs: [],
  applications: [],
  activeTab: 'browse',
  trackerFilter: 'ALL',

  escapeHtml(val) {
    return String(val == null ? '' : val)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  },

  async init() {
    this.setupTabs();
    this.setupTrackerFilters();
    await this.loadData();
    this.setupPostJobModal();
    this.setupApplyModal();
    this.setupFilter();
  },

  setupTabs() {
    const browseBtn = document.getElementById('tabBrowseJobs');
    const trackerBtn = document.getElementById('tabTrackerJobs');
    const sidebarBtn = document.getElementById('openTrackerSidebarBtn');

    if (browseBtn) {
      browseBtn.addEventListener('click', () => this.switchTab('browse'));
    }
    if (trackerBtn) {
      trackerBtn.addEventListener('click', () => this.switchTab('tracker'));
    }
    if (sidebarBtn) {
      sidebarBtn.addEventListener('click', () => this.switchTab('tracker'));
    }
  },

  switchTab(tab) {
    this.activeTab = tab === 'tracker' ? 'tracker' : 'browse';
    const browseBtn = document.getElementById('tabBrowseJobs');
    const trackerBtn = document.getElementById('tabTrackerJobs');
    const jobsList = document.getElementById('jobsList');
    const appsList = document.getElementById('applicationsList');
    const filtersBar = document.getElementById('trackerFiltersBar');

    const isTracker = this.activeTab === 'tracker';
    if (browseBtn) browseBtn.classList.toggle('active', !isTracker);
    if (trackerBtn) trackerBtn.classList.toggle('active', isTracker);
    if (jobsList) jobsList.classList.toggle('hidden', isTracker);
    if (appsList) appsList.classList.toggle('hidden', !isTracker);
    if (filtersBar) filtersBar.classList.toggle('hidden', !isTracker);
  },

  setupTrackerFilters() {
    document.querySelectorAll('.tracker-filter-chip').forEach((chip) => {
      chip.addEventListener('click', () => {
        document.querySelectorAll('.tracker-filter-chip').forEach((c) => c.classList.remove('active'));
        chip.classList.add('active');
        this.trackerFilter = chip.getAttribute('data-status') || 'ALL';
        this.renderApplications();
      });
    });
  },

  async loadJobs() {
    return this.loadData();
  },

  async loadData() {
    const listEl = document.getElementById('jobsList');
    const appsEl = document.getElementById('applicationsList');
    if (!listEl) return;

    try {
      if (this.allJobs.length === 0) {
        listEl.innerHTML =
          '<div style="text-align:center;padding:40px;color:var(--text-muted);"><i class="fa-solid fa-spinner fa-spin fa-2x"></i><p style="margin-top:10px;">Loading job opportunities...</p></div>';
      }

      const [jobsRes, appsRes] = await Promise.all([
        fetch('/api/jobs'),
        fetch('/api/jobs/applications')
      ]);
      const jobsData = await jobsRes.json();
      const appsData = await appsRes.json();

      if (jobsData.success && jobsData.jobs && jobsData.jobs.length > 0) {
        this.allJobs = jobsData.jobs;
        this.applyCurrentSearchFilter();
      } else {
        this.allJobs = [];
        listEl.innerHTML = `
          <div class="card card-padded" style="text-align:center;padding:40px;">
            <i class="fa-solid fa-briefcase" style="font-size:36px;color:var(--primary);margin-bottom:12px;"></i>
            <h3>No jobs posted yet</h3>
            <p style="color:var(--text-muted);margin-top:6px;">Be the first to post an open role at your company!</p>
          </div>
        `;
      }

      if (appsData && appsData.success) {
        this.applications = appsData.applications || [];
        this.updateTrackerSummary(appsData.stats);
        this.renderApplications();
      } else if (appsEl) {
        this.applications = [];
        this.updateTrackerSummary();
        this.renderApplications();
      }
    } catch (e) {
      listEl.innerHTML =
        '<div class="card card-padded" style="color:var(--danger);text-align:center;">Failed to load jobs.</div>';
    }
  },

  updateTrackerSummary(serverStats) {
    const stats = serverStats || {
      total: this.applications.length,
      underReview: this.applications.filter((a) => a.status === 'Under Review').length,
      interview: this.applications.filter((a) => a.status === 'Interview Scheduled').length,
      offer: this.applications.filter((a) => a.status === 'Offer Received').length
    };

    const setTxt = (id, val) => {
      const el = document.getElementById(id);
      if (el) el.textContent = String(val || 0);
    };

    setTxt('trackerTotal', stats.total);
    setTxt('trackerReview', stats.underReview);
    setTxt('trackerInterview', stats.interview);
    setTxt('trackerOffer', stats.offer);
    setTxt('trackerCountBadge', stats.total);
  },

  applyCurrentSearchFilter() {
    const searchInput = document.getElementById('jobSearchInput');
    const locInput = document.getElementById('jobLocInput');
    const q = searchInput ? searchInput.value.toLowerCase().trim() : '';
    const loc = locInput ? locInput.value.toLowerCase().trim() : '';

    const filtered = this.allJobs.filter((j) => {
      const matchesTitle =
        !q ||
        j.title.toLowerCase().includes(q) ||
        j.company.toLowerCase().includes(q) ||
        j.description.toLowerCase().includes(q);
      const matchesLoc = !loc || j.location.toLowerCase().includes(loc);
      return matchesTitle && matchesLoc;
    });

    this.renderJobs(filtered);
  },

  renderJobs(jobs) {
    const listEl = document.getElementById('jobsList');
    if (!listEl) return;

    if (jobs.length === 0) {
      listEl.innerHTML =
        '<div class="card card-padded" style="text-align:center;color:var(--text-muted);">No matching job postings found.</div>';
      return;
    }

    listEl.innerHTML = jobs
      .map((j) => {
        const title = this.escapeHtml(j.title);
        const company = this.escapeHtml(j.company);
        const location = this.escapeHtml(j.location);
        const jobType = this.escapeHtml(j.jobType || 'Full-time');
        const salary = j.salaryRange ? this.escapeHtml(j.salaryRange.replace(/\$/g, '₹')) : '';
        const dateText = this.escapeHtml(j.formattedDate);
        const desc = this.escapeHtml(j.description);
        const appStatus = this.escapeHtml(j.applicationStatus || 'Under Review');

        return `
      <div class="job-card">
        <div class="job-main-info">
          <a href="#" class="job-title" data-id="${j.jobId}">${title}</a>
          <div class="job-company">${company}</div>
          <div class="job-location"><i class="fa-solid fa-location-dot"></i> ${location}</div>
          
          <div class="job-tags-row">
            <span class="job-pill">${jobType}</span>
            ${salary ? `<span class="job-pill salary"><i class="fa-solid fa-indian-rupee-sign"></i> ${salary}</span>` : ''}
            <span class="job-pill" style="color:var(--text-muted);"><i class="fa-regular fa-clock"></i> ${dateText}</span>
          </div>

          <div class="job-description-preview">${desc}</div>
        </div>

        <div class="job-apply-actions">
          ${
            j.applied
              ? `
            <div class="applied-badge"><i class="fa-solid fa-circle-check"></i> Applied · ${appStatus}</div>
            <button type="button" class="btn btn-outline btn-sm track-app-btn" data-app-id="${j.appId || ''}">
              Track Status
            </button>
          `
              : `
            <button class="btn btn-primary btn-sm open-apply-btn" data-id="${j.jobId}" data-title="${title}" data-company="${company}">
              Easy Apply
            </button>
          `
          }
        </div>
      </div>
    `;
      })
      .join('');

    this.attachApplyEvents();
  },

  renderApplications() {
    const appsEl = document.getElementById('applicationsList');
    if (!appsEl) return;

    const list =
      this.trackerFilter === 'ALL'
        ? this.applications
        : this.applications.filter((a) => a.status === this.trackerFilter);

    if (list.length === 0) {
      appsEl.innerHTML = `
        <div class="card card-padded" style="text-align:center;padding:38px;">
          <i class="fa-solid fa-clipboard-check" style="font-size:34px;color:var(--primary);margin-bottom:10px;"></i>
          <h3 style="font-size:17px;">No applications ${this.trackerFilter === 'ALL' ? 'yet' : 'in this stage'}</h3>
          <p style="color:var(--text-muted);margin:8px 0 16px;">Apply to roles from Browse Jobs to track review, interviews, and offers here.</p>
          <button type="button" id="browseFromEmptyBtn" class="btn btn-primary btn-sm">Browse Open Roles</button>
        </div>
      `;
      const cta = document.getElementById('browseFromEmptyBtn');
      if (cta) cta.addEventListener('click', () => this.switchTab('browse'));
      return;
    }

    const stages = ['Applied', 'Under Review', 'Interview Scheduled', 'Offer Received'];
    const statusOptions = [
      'Under Review',
      'Interview Scheduled',
      'Offer Received',
      'Rejected',
      'Withdrawn'
    ];

    const getPillClass = (status) => {
      if (status === 'Interview Scheduled') return 'status-interview';
      if (status === 'Offer Received') return 'status-offer';
      if (status === 'Rejected') return 'status-rejected';
      if (status === 'Withdrawn') return 'status-withdrawn';
      return '';
    };

    const getStepState = (idx, status) => {
      if (idx === 0) return 'completed';
      if (status === 'Rejected' || status === 'Withdrawn') {
        return idx === 1 ? 'halted' : '';
      }
      const activeIdx = stages.indexOf(status);
      if (activeIdx === -1) return idx === 1 ? 'active' : '';
      if (status === 'Offer Received') return 'completed';
      if (idx < activeIdx) return 'completed';
      if (idx === activeIdx) return 'active';
      return '';
    };

    appsEl.innerHTML = list
      .map((a) => {
        const title = this.escapeHtml(a.title);
        const company = this.escapeHtml(a.company);
        const location = this.escapeHtml(a.location);
        const jobType = this.escapeHtml(a.jobType || 'Full-time');
        const salary = a.salaryRange ? this.escapeHtml(a.salaryRange.replace(/\$/g, '₹')) : '';
        const appliedDate = this.escapeHtml(a.formattedDate);
        const note = this.escapeHtml(a.resumeNote);
        const status = a.status || 'Under Review';

        return `
        <div class="card tracker-card" data-app-id="${a.appId}">
          <div class="tracker-card-header">
            <div>
              <div class="job-title">${title}</div>
              <div class="job-company">${company}</div>
              <div class="job-location"><i class="fa-solid fa-location-dot"></i> ${location}</div>
            </div>
            <span class="tracker-status-pill ${getPillClass(status)}">
              <i class="fa-solid fa-circle-dot"></i> ${this.escapeHtml(status)}
            </span>
          </div>

          <div class="job-tags-row" style="margin-top:10px;">
            <span class="job-pill">${jobType}</span>
            ${salary ? `<span class="job-pill salary"><i class="fa-solid fa-indian-rupee-sign"></i> ${salary}</span>` : ''}
            <span class="job-pill" style="color:var(--text-muted);"><i class="fa-regular fa-calendar"></i> Applied ${appliedDate}</span>
          </div>

          <div class="tracker-stage-bar">
            ${stages
              .map((stage, idx) => {
                const state = getStepState(idx, status);
                const label =
                  state === 'halted' ? this.escapeHtml(status) : this.escapeHtml(stage);
                return `
                <div class="tracker-stage-step ${state}">
                  <div class="tracker-stage-line"></div>
                  <span>${label}</span>
                </div>
              `;
              })
              .join('')}
          </div>

          ${note ? `<div class="tracker-note"><strong>Cover note:</strong> ${note}</div>` : ''}

          <div class="tracker-controls" style="margin-top:14px;">
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
              <label for="statusSelect-${a.appId}" style="font-size:13px;font-weight:600;color:var(--text-secondary);">Stage:</label>
              <select id="statusSelect-${a.appId}" class="tracker-status-select" data-app-id="${a.appId}">
                ${statusOptions
                  .map(
                    (opt) =>
                      `<option value="${opt}" ${opt === status ? 'selected' : ''}>${opt}</option>`
                  )
                  .join('')}
              </select>
            </div>
            <button type="button" class="btn btn-outline btn-sm withdraw-app-btn" data-app-id="${a.appId}">
              <i class="fa-solid fa-trash-can"></i> Withdraw
            </button>
          </div>
        </div>
      `;
      })
      .join('');

    this.attachTrackerEvents();
  },

  attachTrackerEvents() {
    document.querySelectorAll('.tracker-status-select').forEach((sel) => {
      sel.addEventListener('change', async () => {
        const appId = sel.getAttribute('data-app-id');
        const status = sel.value;
        try {
          const body = new URLSearchParams({ appId, status });
          const res = await fetch('/api/jobs/application-status', {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: body.toString()
          });
          const data = await res.json();
          if (data.success) {
            App.toast(`Application moved to ${status}`, 'success');
            await this.loadData();
          } else {
            App.toast(data.error || 'Failed to update status', 'error');
          }
        } catch (e) {
          App.toast('Network error updating status', 'error');
        }
      });
    });

    document.querySelectorAll('.withdraw-app-btn').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const appId = btn.getAttribute('data-app-id');
        try {
          const body = new URLSearchParams({ appId });
          const res = await fetch('/api/jobs/withdraw', {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: body.toString()
          });
          const data = await res.json();
          if (data.success) {
            App.toast('Application withdrawn', 'success');
            await this.loadData();
          } else {
            App.toast(data.error || 'Failed to withdraw application', 'error');
          }
        } catch (e) {
          App.toast('Network error withdrawing application', 'error');
        }
      });
    });
  },

  setupFilter() {
    const searchInput = document.getElementById('jobSearchInput');
    const locInput = document.getElementById('jobLocInput');

    const doFilter = () => this.applyCurrentSearchFilter();
    if (searchInput) searchInput.addEventListener('input', doFilter);
    if (locInput) locInput.addEventListener('input', doFilter);
  },

  attachApplyEvents() {
    document.querySelectorAll('.open-apply-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const jobId = btn.getAttribute('data-id');
        const title = btn.getAttribute('data-title');
        const company = btn.getAttribute('data-company');

        const modal = document.getElementById('applyJobModal');
        document.getElementById('applyJobId').value = jobId;
        document.getElementById('applyJobModalTitle').textContent = `Apply for ${title} at ${company}`;
        modal.classList.add('show');
      });
    });

    document.querySelectorAll('.track-app-btn').forEach((btn) => {
      btn.addEventListener('click', () => this.switchTab('tracker'));
    });
  },

  setupApplyModal() {
    const modal = document.getElementById('applyJobModal');
    const closeBtn = document.getElementById('closeApplyModalBtn');
    const form = document.getElementById('applyJobForm');

    if (closeBtn && modal) {
      closeBtn.addEventListener('click', () => modal.classList.remove('show'));
    }

    if (form) {
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const jobId = document.getElementById('applyJobId').value;
        const note = document.getElementById('applyNote').value;

        const formData = new URLSearchParams();
        formData.append('jobId', jobId);
        formData.append('note', note);

        try {
          const res = await fetch('/api/jobs/apply', {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: formData.toString()
          });
          const data = await res.json();
          if (data.success) {
            App.toast('Application submitted successfully!', 'success');
            modal.classList.remove('show');
            await this.loadData();
          } else {
            App.toast(data.error || 'Failed to submit application', 'error');
          }
        } catch (e) {
          App.toast('Network error applying for job', 'error');
        }
      });
    }
  },

  setupPostJobModal() {
    const trigger = document.getElementById('openPostJobBtn');
    const modal = document.getElementById('postJobModal');
    const closeBtn = document.getElementById('closePostJobModalBtn');
    const form = document.getElementById('postJobForm');

    if (trigger && modal) {
      trigger.addEventListener('click', () => modal.classList.add('show'));
    }
    if (closeBtn && modal) {
      closeBtn.addEventListener('click', () => modal.classList.remove('show'));
    }

    if (form) {
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const formData = new URLSearchParams(new FormData(form));
        try {
          const res = await fetch('/api/jobs/create', {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: formData.toString()
          });
          const data = await res.json();
          if (data.success) {
            App.toast('Job posted successfully!', 'success');
            modal.classList.remove('show');
            form.reset();
            await this.loadData();
          } else {
            App.toast(data.error || 'Failed to post job', 'error');
          }
        } catch (e) {
          App.toast('Network error posting job', 'error');
        }
      });
    }
  }
};
