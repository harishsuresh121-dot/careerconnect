/**
 * CareerConnect - Jobs & Career Opportunities Module
 */
const Jobs = {
  allJobs: [],

  async init() {
    await this.loadJobs();
    this.setupPostJobModal();
    this.setupApplyModal();
    this.setupFilter();
  },

  async loadJobs() {
    const listEl = document.getElementById('jobsList');
    if (!listEl) return;

    try {
      listEl.innerHTML = '<div style="text-align:center;padding:40px;color:var(--text-muted);"><i class="fa-solid fa-spinner fa-spin fa-2x"></i><p style="margin-top:10px;">Loading job opportunities...</p></div>';
      const res = await fetch('/api/jobs');
      const data = await res.json();

      if (data.success && data.jobs && data.jobs.length > 0) {
        this.allJobs = data.jobs;
        this.renderJobs(this.allJobs);
      } else {
        listEl.innerHTML = `
          <div class="card card-padded" style="text-align:center;padding:40px;">
            <i class="fa-solid fa-briefcase" style="font-size:36px;color:var(--primary);margin-bottom:12px;"></i>
            <h3>No jobs posted yet</h3>
            <p style="color:var(--text-muted);margin-top:6px;">Be the first to post an open role at your company!</p>
          </div>
        `;
      }
    } catch (e) {
      listEl.innerHTML = '<div class="card card-padded" style="color:var(--danger);text-align:center;">Failed to load jobs.</div>';
    }
  },

  renderJobs(jobs) {
    const listEl = document.getElementById('jobsList');
    if (!listEl) return;

    if (jobs.length === 0) {
      listEl.innerHTML = '<div class="card card-padded" style="text-align:center;color:var(--text-muted);">No matching job postings found.</div>';
      return;
    }

    listEl.innerHTML = jobs.map(j => `
      <div class="job-card">
        <div class="job-main-info">
          <a href="#" class="job-title" data-id="${j.jobId}">${j.title}</a>
          <div class="job-company">${j.company}</div>
          <div class="job-location"><i class="fa-solid fa-location-dot"></i> ${j.location}</div>
          
          <div class="job-tags-row">
            <span class="job-pill">${j.jobType || 'Full-time'}</span>
            ${j.salaryRange ? `<span class="job-pill salary"><i class="fa-solid fa-indian-rupee-sign"></i> ${j.salaryRange.replace('$', '₹')}</span>` : ''}
            <span class="job-pill" style="color:var(--text-muted);"><i class="fa-regular fa-clock"></i> ${j.formattedDate}</span>
          </div>

          <div class="job-description-preview">${j.description}</div>
        </div>

        <div class="job-apply-actions">
          ${j.applied ? `
            <div class="applied-badge"><i class="fa-solid fa-circle-check"></i> Applied</div>
          ` : `
            <button class="btn btn-primary btn-sm open-apply-btn" data-id="${j.jobId}" data-title="${j.title}" data-company="${j.company}">
              Easy Apply
            </button>
          `}
        </div>
      </div>
    `).join('');

    this.attachApplyEvents();
  },

  setupFilter() {
    const searchInput = document.getElementById('jobSearchInput');
    const locInput = document.getElementById('jobLocInput');

    const doFilter = () => {
      const q = searchInput ? searchInput.value.toLowerCase().trim() : '';
      const loc = locInput ? locInput.value.toLowerCase().trim() : '';

      const filtered = this.allJobs.filter(j => {
        const matchesTitle = !q || j.title.toLowerCase().includes(q) || j.company.toLowerCase().includes(q) || j.description.toLowerCase().includes(q);
        const matchesLoc = !loc || j.location.toLowerCase().includes(loc);
        return matchesTitle && matchesLoc;
      });

      this.renderJobs(filtered);
    };

    if (searchInput) searchInput.addEventListener('input', doFilter);
    if (locInput) locInput.addEventListener('input', doFilter);
  },

  attachApplyEvents() {
    document.querySelectorAll('.open-apply-btn').forEach(btn => {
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
            await this.loadJobs();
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
            await this.loadJobs();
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
