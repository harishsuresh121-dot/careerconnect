/**
 * CareerConnect - News Feed, Post Sharing & Comment @Mentions Module
 */
const Feed = {
  postsMap: {},
  userDirectory: [],
  directoryLoaded: false,

  async init() {
    await Promise.all([
      this.loadSidebarProfile(),
      this.loadUserDirectory()
    ]);
    await this.loadPosts();
    this.setupPostModal();
    this.setupShareModal();
  },

  escapeHtml(str = '') {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  },

  resolveAvatar(avatar) {
    const raw = typeof avatar === 'string' ? avatar.trim() : '';
    if (!raw) return 'images/default-avatar.png';
    if (/^(?:images\/)?avatar\d+\.png$/i.test(raw)) return 'images/default-avatar.png';
    if (raw.startsWith('http') || raw.startsWith('/') || raw.startsWith('data:')) {
      return raw;
    }
    return 'images/' + raw;
  },

  isLegacyBanner(banner) {
    return /^(?:images\/)?banner\d+\.png$/i.test(String(banner || '').trim());
  },

  async loadUserDirectory() {
    if (this.directoryLoaded && this.userDirectory.length > 0) return;
    try {
      const res = await fetch('/api/users/directory');
      const data = await res.json();
      if (data.success && Array.isArray(data.users)) {
        this.userDirectory = data.users;
        this.directoryLoaded = true;
      }
    } catch (e) {
      console.warn('Could not preload user directory for mentions:', e);
    }
  },

  /**
   * Convert @mentions inside comment text into clickable profile pills with ID tooltips.
   */
  formatCommentWithMentions(rawText = '') {
    let safe = this.escapeHtml(rawText);

    // Build directory lookup sorted longest-name-first so full names match before first names
    const users = [...this.userDirectory].sort((a, b) => (b.name || '').length - (a.name || '').length);
    for (const u of users) {
      if (!u.name) continue;
      const escapedName = this.escapeHtml(u.name).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const namePattern = new RegExp(`@${escapedName}(?:\\s*\\(#?ID\\s*${u.userId}\\))?(?![\\w])`, 'gi');
      safe = safe.replace(
        namePattern,
        `<a href="user_profile.html?userId=${u.userId}" class="comment-mention" title="Profile ID #${u.userId}">@${this.escapeHtml(u.name)} <span style="font-size:10px;opacity:0.85;">#${u.userId}</span></a>`
      );
    }

    // Highlight any fallback @id or @handle mentions not yet wrapped in an <a> tag
    safe = safe.replace(/(^|[\s(>])@([a-zA-Z0-9_.-]+)/g, (match, prefix, handle) => {
      return `${prefix}<span class="comment-mention">@${handle}</span>`;
    });

    return safe;
  },

  renderCommentItem(c) {
    const avatar = this.resolveAvatar(c.authorAvatar);
    const uid = c.userId || 0;
    const headline = this.escapeHtml(c.authorHeadline || 'Professional at CareerConnect');
    const authorName = this.escapeHtml(c.authorName || 'Member');
    const formattedBody = this.formatCommentWithMentions(c.commentText || '');

    return `
      <div class="comment-item" id="comment-${c.commentId || Date.now()}" data-user-id="${uid}">
        <a href="user_profile.html?userId=${uid}">
          <img src="${avatar}" class="comment-avatar" alt="${authorName}" onerror="this.src='images/default-avatar.png'" />
        </a>
        <div class="comment-bubble">
          <div class="comment-header-row">
            <div>
              <a href="user_profile.html?userId=${uid}" class="comment-author-name">${authorName}</a>
              <span class="comment-user-badge" title="Member User ID">ID #${uid}</span>
            </div>
            <small style="color:var(--text-muted);font-size:10.5px;">${this.escapeHtml(c.formattedDate || 'Just now')}</small>
          </div>
          <div class="comment-author-headline">${headline}</div>
          <div class="comment-text">${formattedBody}</div>
          <div class="comment-actions-row">
            <button type="button" class="comment-reply-action" data-post-id="${c.postId}" data-name="${authorName}">
              <i class="fa-solid fa-at"></i> Mention / Reply
            </button>
          </div>
        </div>
      </div>
    `;
  },

  async loadSidebarProfile() {
    if (!App.currentUser) return;
    try {
      const res = await fetch('/api/profile');
      const data = await res.json();
      if (data.success && data.profile) {
        const p = data.profile;
        const nameEl = document.getElementById('sidebarName');
        const headlineEl = document.getElementById('sidebarHeadline');
        const avatarEl = document.getElementById('sidebarAvatar');
        const connCountEl = document.getElementById('sidebarConnCount');
        const postCountEl = document.getElementById('sidebarPostCount');

        if (nameEl) nameEl.textContent = p.name;
        if (headlineEl) headlineEl.textContent = p.headline || 'Professional at CareerConnect';
        if (avatarEl) {
          avatarEl.src = this.resolveAvatar(p.image || p.avatar || '');
        }
        const bannerEl = document.querySelector('.sidebar-profile-banner');
        const heroEl = document.querySelector('.feed-hero');
        if (bannerEl) {
          const rawBanner = String(p.bannerImage || p.banner_image || '').trim();
          const banner = rawBanner && !this.isLegacyBanner(rawBanner) ? rawBanner : '';
          if (banner) {
            const bannerUrl = (banner.startsWith('http') || banner.startsWith('/') || banner.startsWith('data:')) ? banner : 'images/' + banner;
            bannerEl.style.backgroundImage = `url('${bannerUrl}')`;
            bannerEl.style.backgroundSize = 'cover';
            bannerEl.style.backgroundPosition = 'center';
            if (heroEl) heroEl.classList.add('has-cover');
          } else {
            bannerEl.style.backgroundImage = '';
            if (heroEl) heroEl.classList.remove('has-cover');
          }
        }
        if (connCountEl) connCountEl.textContent = p.connectionCount || 0;
        if (postCountEl) postCountEl.textContent = p.postCount || 0;
      }
    } catch (e) {
      console.error('Error loading sidebar profile:', e);
    }
  },

  async loadPosts() {
    const feedContainer = document.getElementById('feedStream');
    if (!feedContainer) return;

    try {
      feedContainer.innerHTML = `
        <div class="post-skeleton" aria-hidden="true">
          <div class="skeleton-head">
            <span class="skeleton-avatar"></span>
            <div class="skeleton-head-copy">
              <span class="skeleton-line w-40"></span>
              <span class="skeleton-line w-55 short"></span>
            </div>
          </div>
          <span class="skeleton-line w-95"></span>
          <span class="skeleton-line w-85"></span>
          <span class="skeleton-line w-60"></span>
        </div>
        <div class="post-skeleton" aria-hidden="true">
          <div class="skeleton-head">
            <span class="skeleton-avatar"></span>
            <div class="skeleton-head-copy">
              <span class="skeleton-line w-35"></span>
              <span class="skeleton-line w-50 short"></span>
            </div>
          </div>
          <span class="skeleton-line w-90"></span>
          <span class="skeleton-line w-75"></span>
        </div>
      `;
      const res = await fetch('/api/feed');
      const data = await res.json();

      if (data.success && data.posts && data.posts.length > 0) {
        this.postsMap = {};
        data.posts.forEach(p => {
          this.postsMap[p.postId] = p;
        });

        feedContainer.innerHTML = data.posts.map(p => this.renderPostCard(p)).join('');
        this.attachPostEvents();
      } else {
        feedContainer.innerHTML = `
          <div class="card feed-empty-state">
            <span class="empty-icon" aria-hidden="true"><i class="fa-regular fa-comments"></i></span>
            <h3>Your community is listening</h3>
            <p>Be the first to share an update, or connect with colleagues to see their posts.</p>
          </div>
        `;
      }
    } catch (e) {
      feedContainer.innerHTML = '<div class="card card-padded" style="color:var(--danger);text-align:center;">Failed to load feed. Please refresh.</div>';
    }
  },

  renderPostCard(p) {
    this.postsMap[p.postId] = p;
    const avatar = this.resolveAvatar(p.authorAvatar);
    const isAuthor = App.currentUser && App.currentUser.userId === p.userId;

    let mediaHtml = '';
    if (p.image && p.image.trim() !== '') {
      mediaHtml = `
        <div class="post-media-wrap">
          <img src="images/${p.image}" class="post-media-img" alt="Post Attachment" onerror="this.style.display='none'" />
        </div>
      `;
    }

    let fileHtml = '';
    if (p.fileUrl && p.fileUrl.trim() !== '') {
      fileHtml = `
        <div class="post-file-attachment">
          <div class="post-file-info">
            <i class="fa-solid fa-file-pdf" style="font-size:22px;color:var(--danger);"></i>
            <span>${this.escapeHtml(p.fileUrl)}</span>
          </div>
          <a href="files/${p.fileUrl}" target="_blank" class="btn btn-secondary btn-sm">
            <i class="fa-solid fa-download"></i> View / Download
          </a>
        </div>
      `;
    }

    const likeCount = Number(p.likesCount) || 0;
    const commentCount = p.comments ? p.comments.length : 0;
    const likeLabel = likeCount === 1 ? 'like' : 'likes';
    const commentLabel = commentCount === 1 ? 'comment' : 'comments';
    const commentsHtml = commentCount > 0
      ? p.comments.map(c => this.renderCommentItem(c)).join('')
      : '<p class="no-comments-text" style="color:var(--text-muted);font-size:12px;">No comments yet. Type @ to mention a colleague!</p>';

    return `
      <article class="post-card" id="post-${p.postId}">
        <header class="post-header">
          <div class="post-author-info">
            <a href="user_profile.html?userId=${p.userId}">
              <img src="${avatar}" class="post-author-avatar" alt="${this.escapeHtml(p.authorName)}" onerror="this.src='images/default-avatar.png'" />
            </a>
            <div>
              <a href="user_profile.html?userId=${p.userId}" class="post-author-name">${this.escapeHtml(p.authorName)}</a>
              <div class="post-author-headline">${this.escapeHtml(p.authorHeadline || 'Professional')}</div>
              <div class="post-timestamp"><i class="fa-regular fa-clock"></i> ${this.escapeHtml(p.formattedDate)}</div>
            </div>
          </div>
          ${isAuthor ? `
            <button class="btn btn-sm btn-secondary delete-post-btn" data-id="${p.postId}" title="Delete post" aria-label="Delete post">
              <i class="fa-solid fa-trash-can" aria-hidden="true"></i>
            </button>
          ` : ''}
        </header>

        <div class="post-body">
          <div class="post-text" style="white-space:pre-line;">${this.escapeHtml(p.content)}</div>
          ${mediaHtml}
          ${fileHtml}
        </div>

        <div class="post-stats-bar">
          <span class="post-stat">
            <span class="stat-icon like" aria-hidden="true"><i class="fa-solid fa-heart"></i></span>
            <strong class="like-count" id="like-count-${p.postId}">${likeCount}</strong>
            <span class="stat-label" id="like-label-${p.postId}">${likeLabel}</span>
          </span>
          <span class="post-stat">
            <span class="stat-icon comment" aria-hidden="true"><i class="fa-regular fa-comment"></i></span>
            <strong id="comment-count-${p.postId}">${commentCount}</strong>
            <span class="stat-label" id="comment-label-${p.postId}">${commentLabel}</span>
          </span>
        </div>

        <div class="post-reactions-row">
          <button class="reaction-btn like-btn ${p.likedByCurrentUser ? 'liked' : ''}" data-id="${p.postId}" aria-pressed="${p.likedByCurrentUser ? 'true' : 'false'}">
            <i class="fa-solid fa-thumbs-up"></i>
            <span>Like</span>
          </button>
          <button class="reaction-btn toggle-comment-btn" data-id="${p.postId}">
            <i class="fa-regular fa-comment-dots"></i>
            <span>Comment</span>
          </button>
          <button class="reaction-btn share-btn" data-id="${p.postId}">
            <i class="fa-solid fa-share-nodes"></i>
            <span>Share</span>
          </button>
        </div>

        <div class="comments-section" id="comments-box-${p.postId}" style="display:none;">
          <div class="comment-input-row">
            <div class="comment-input-wrap">
              <ul class="mention-dropdown" id="mention-dropdown-${p.postId}"></ul>
              <input type="text" class="comment-input" id="comment-input-${p.postId}" data-post-id="${p.postId}" placeholder="Add a comment... Type @ to mention someone" autocomplete="off" />
            </div>
            <button type="button" class="comment-mention-btn" data-post-id="${p.postId}" title="Mention a person (@)">
              <i class="fa-solid fa-at"></i>
            </button>
            <button class="btn btn-primary btn-sm submit-comment-btn" data-id="${p.postId}">Post</button>
          </div>
          <div class="comments-list" id="comments-list-${p.postId}">
            ${commentsHtml}
          </div>
        </div>
      </article>
    `;
  },

  showMentionDropdown(postId, filterQuery = '') {
    const dropdown = document.getElementById(`mention-dropdown-${postId}`);
    if (!dropdown) return;

    const q = filterQuery.toLowerCase().trim();
    const matches = this.userDirectory.filter(u =>
      !q || (u.name && u.name.toLowerCase().includes(q)) || String(u.userId) === q
    );

    if (matches.length === 0) {
      dropdown.classList.remove('show');
      return;
    }

    dropdown.innerHTML = matches.map(u => `
      <li class="mention-item" data-post-id="${postId}" data-name="${this.escapeHtml(u.name)}" data-user-id="${u.userId}">
        <img src="${this.resolveAvatar(u.avatar)}" class="mention-item-avatar" alt="${this.escapeHtml(u.name)}" onerror="this.src='images/default-avatar.png'" />
        <div style="min-width:0;flex:1;">
          <div class="mention-item-name">${this.escapeHtml(u.name)}</div>
          <div class="mention-item-id">ID #${u.userId} &bull; ${this.escapeHtml((u.headline || '').slice(0, 32))}</div>
        </div>
      </li>
    `).join('');

    dropdown.querySelectorAll('.mention-item').forEach(item => {
      item.addEventListener('mousedown', (e) => {
        e.preventDefault();
        const name = item.getAttribute('data-name');
        this.insertMention(postId, name);
        dropdown.classList.remove('show');
      });
    });

    dropdown.classList.add('show');
  },

  insertMention(postId, name) {
    const input = document.getElementById(`comment-input-${postId}`);
    if (!input) return;

    const val = input.value;
    const lastAt = val.lastIndexOf('@');
    if (lastAt !== -1) {
      input.value = `${val.slice(0, lastAt)}@${name} `;
    } else {
      const spacer = val.length > 0 && !val.endsWith(' ') ? ' ' : '';
      input.value = `${val}${spacer}@${name} `;
    }
    input.focus();
  },

  async submitComment(postId) {
    const input = document.getElementById(`comment-input-${postId}`);
    if (!input || !input.value.trim()) return;

    const text = input.value.trim();
    try {
      const form = new URLSearchParams();
      form.append('postId', postId);
      form.append('commentText', text);
      const res = await fetch('/api/posts/comment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: form.toString()
      });
      const data = await res.json();
      if (data.success) {
        input.value = '';
        const list = document.getElementById(`comments-list-${postId}`);
        if (list) {
          const noComments = list.querySelector('.no-comments-text');
          if (noComments) noComments.remove();

          const c = data.comment || {
            commentId: Date.now(),
            postId,
            userId: App.currentUser.userId,
            authorName: App.currentUser.name,
            authorHeadline: App.currentUser.headline || 'Professional',
            authorAvatar: App.currentUser.avatar || '',
            commentText: text,
            formattedDate: 'Just now'
          };

          list.insertAdjacentHTML('beforeend', this.renderCommentItem(c));
          this.attachCommentReplyEvents(list);
        }

        const countEl = document.getElementById(`comment-count-${postId}`);
        if (countEl) {
          const next = parseInt(countEl.textContent || '0', 10) + 1;
          countEl.textContent = next;
          const labelEl = document.getElementById(`comment-label-${postId}`);
          if (labelEl) labelEl.textContent = next === 1 ? 'comment' : 'comments';
        }
        App.toast('Comment posted!', 'success');
      } else {
        App.toast(data.error || 'Failed to post comment', 'error');
      }
    } catch (e) {
      App.toast('Failed to post comment', 'error');
    }
  },

  attachCommentReplyEvents(scope = document) {
    scope.querySelectorAll('.comment-reply-action').forEach(btn => {
      if (btn.dataset.bound) return;
      btn.dataset.bound = '1';
      btn.addEventListener('click', () => {
        const postId = btn.getAttribute('data-post-id');
        const name = btn.getAttribute('data-name');
        const box = document.getElementById(`comments-box-${postId}`);
        if (box) box.style.display = 'block';
        this.insertMention(postId, name);
      });
    });
  },

  attachPostEvents() {
    this.loadUserDirectory();

    // Like button
    document.querySelectorAll('.like-btn').forEach(btn => {
      btn.addEventListener('click', async () => {
        const postId = btn.getAttribute('data-id');
        try {
          const form = new URLSearchParams();
          form.append('postId', postId);
          const res = await fetch('/api/posts/like', {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: form.toString()
          });
          const data = await res.json();
          if (data.success) {
            btn.classList.toggle('liked', data.liked);
            btn.setAttribute('aria-pressed', data.liked ? 'true' : 'false');
            const countEl = document.getElementById(`like-count-${postId}`);
            if (countEl) {
              const cur = parseInt(countEl.textContent || '0', 10);
              const next = data.liked ? cur + 1 : Math.max(0, cur - 1);
              countEl.textContent = next;
              const labelEl = document.getElementById(`like-label-${postId}`);
              if (labelEl) labelEl.textContent = next === 1 ? 'like' : 'likes';
            }
          }
        } catch (e) {
          console.error(e);
        }
      });
    });

    // Toggle comments
    document.querySelectorAll('.toggle-comment-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const postId = btn.getAttribute('data-id');
        const box = document.getElementById(`comments-box-${postId}`);
        if (box) {
          const opening = box.style.display === 'none';
          box.style.display = opening ? 'block' : 'none';
          if (opening) {
            const input = document.getElementById(`comment-input-${postId}`);
            if (input) input.focus();
          }
        }
      });
    });

    // @Mention input & toolbar triggers
    document.querySelectorAll('.comment-input').forEach(input => {
      const postId = input.getAttribute('data-post-id');
      input.addEventListener('input', () => {
        const val = input.value;
        const match = val.match(/@([a-zA-Z0-9\s]*)$/);
        if (match) {
          this.showMentionDropdown(postId, match[1]);
        } else {
          const dd = document.getElementById(`mention-dropdown-${postId}`);
          if (dd) dd.classList.remove('show');
        }
      });
      input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          const dd = document.getElementById(`mention-dropdown-${postId}`);
          if (dd) dd.classList.remove('show');
          this.submitComment(postId);
        } else if (e.key === 'Escape') {
          const dd = document.getElementById(`mention-dropdown-${postId}`);
          if (dd) dd.classList.remove('show');
        }
      });
      input.addEventListener('blur', () => {
        setTimeout(() => {
          const dd = document.getElementById(`mention-dropdown-${postId}`);
          if (dd) dd.classList.remove('show');
        }, 150);
      });
    });

    document.querySelectorAll('.comment-mention-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const postId = btn.getAttribute('data-post-id');
        const dd = document.getElementById(`mention-dropdown-${postId}`);
        if (dd && dd.classList.contains('show')) {
          dd.classList.remove('show');
        } else {
          const input = document.getElementById(`comment-input-${postId}`);
          if (input && !input.value.endsWith('@')) {
            input.value += (input.value && !input.value.endsWith(' ') ? ' ' : '') + '@';
          }
          if (input) input.focus();
          this.showMentionDropdown(postId, '');
        }
      });
    });

    this.attachCommentReplyEvents();

    // Share button
    document.querySelectorAll('.share-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        const postId = btn.getAttribute('data-id');
        this.openShareModal(postId);
      });
    });

    // Submit comment button
    document.querySelectorAll('.submit-comment-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const postId = btn.getAttribute('data-id');
        this.submitComment(postId);
      });
    });

    // Delete post
    document.querySelectorAll('.delete-post-btn').forEach(btn => {
      btn.addEventListener('click', async () => {
        if (!confirm('Are you sure you want to delete this post?')) return;
        const postId = btn.getAttribute('data-id');
        try {
          const res = await fetch('/DeletePostServlet?postId=' + postId);
          const data = await res.json();
          if (data.success) {
            const card = document.getElementById(`post-${postId}`);
            if (card) card.remove();
            App.toast('Post deleted', 'success');
          } else {
            App.toast(data.error || 'Failed to delete post', 'error');
          }
        } catch (e) {
          App.toast('Failed to delete post', 'error');
        }
      });
    });
  },

  openShareModal(postId) {
    const post = this.postsMap[postId];
    if (!post) {
      App.toast('Post details not found', 'error');
      return;
    }

    const modal = document.getElementById('sharePostModal');
    if (!modal) return;

    document.getElementById('sharePostId').value = postId;
    document.getElementById('shareCommentaryInput').value = '';

    const authorEl = document.getElementById('shareOriginalAuthor');
    const headlineEl = document.getElementById('shareOriginalHeadline');
    const avatarEl = document.getElementById('shareOriginalAvatar');
    const contentEl = document.getElementById('shareOriginalContent');

    if (authorEl) authorEl.textContent = post.authorName;
    if (headlineEl) headlineEl.textContent = post.authorHeadline || 'Professional';
    if (avatarEl) avatarEl.src = this.resolveAvatar(post.authorAvatar);
    if (contentEl) contentEl.textContent = post.content;

    const postUrl = `${window.location.origin}/feed.html#post-${postId}`;
    const shareText = `Check out this update by ${post.authorName} on CareerConnect: "${post.content.length > 100 ? post.content.substring(0, 100) + '...' : post.content}"`;

    const whatsappLink = document.getElementById('shareWhatsappLink');
    if (whatsappLink) {
      whatsappLink.href = `https://api.whatsapp.com/send?text=${encodeURIComponent(shareText + ' ' + postUrl)}`;
    }

    const twitterLink = document.getElementById('shareTwitterLink');
    if (twitterLink) {
      twitterLink.href = `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent(postUrl)}`;
    }

    const linkedinLink = document.getElementById('shareLinkedinLink');
    if (linkedinLink) {
      linkedinLink.href = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(postUrl)}`;
    }

    const emailLink = document.getElementById('shareEmailLink');
    if (emailLink) {
      emailLink.href = `mailto:?subject=${encodeURIComponent('CareerConnect Post by ' + post.authorName)}&body=${encodeURIComponent(shareText + '\n\nRead more at: ' + postUrl)}`;
    }

    const directMsgBtn = document.getElementById('sendDirectMsgBtn');
    if (directMsgBtn) {
      directMsgBtn.onclick = () => {
        window.location.href = `messages.html?sharePostId=${postId}`;
      };
    }

    const copyBtn = document.getElementById('copyShareLinkBtn');
    if (copyBtn) {
      copyBtn.innerHTML = '<i class="fa-regular fa-copy"></i> Copy Post Link';
      copyBtn.onclick = () => {
        navigator.clipboard.writeText(postUrl).then(() => {
          copyBtn.innerHTML = '<i class="fa-solid fa-check" style="color:var(--secondary);"></i> Link Copied!';
          App.toast('Post link copied to clipboard!', 'success');
          setTimeout(() => {
            copyBtn.innerHTML = '<i class="fa-regular fa-copy"></i> Copy Post Link';
          }, 2500);
        });
      };
    }

    modal.classList.add('show');
  },

  setupShareModal() {
    const modal = document.getElementById('sharePostModal');
    const closeBtn = document.getElementById('closeShareModalBtn');
    const form = document.getElementById('sharePostForm');

    if (closeBtn && modal) {
      closeBtn.addEventListener('click', () => modal.classList.remove('show'));
    }

    if (form) {
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const postId = document.getElementById('sharePostId').value;
        const commentary = document.getElementById('shareCommentaryInput').value.trim();
        const submitBtn = document.getElementById('submitShareBtn');

        if (!postId) return;

        submitBtn.disabled = true;
        submitBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Sharing to Feed...';

        try {
          const params = new URLSearchParams();
          params.append('postId', postId);
          params.append('commentary', commentary);

          const res = await fetch('/api/posts/share', {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: params.toString()
          });

          const data = await res.json();
          if (data.success) {
            App.toast('Post shared to your feed successfully!', 'success');
            modal.classList.remove('show');
            form.reset();
            await this.loadPosts();
          } else {
            App.toast(data.error || 'Failed to share post', 'error');
          }
        } catch (err) {
          App.toast('Network error sharing post', 'error');
        } finally {
          submitBtn.disabled = false;
          submitBtn.innerHTML = '<i class="fa-solid fa-repeat"></i> Repost to Feed';
        }
      });
    }
  },

  setupPostModal() {
    const trigger = document.getElementById('openPostModalBtn');
    const modal = document.getElementById('createPostModal');
    const closeBtn = document.getElementById('closePostModalBtn');
    const form = document.getElementById('createPostForm');

    if (trigger && modal) {
      trigger.addEventListener('click', () => modal.classList.add('show'));
    }
    if (closeBtn && modal) {
      closeBtn.addEventListener('click', () => modal.classList.remove('show'));
    }

    if (form) {
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const contentInput = document.getElementById('postContentInput');
        const fileInput = document.getElementById('postFileInput');
        const submitBtn = form.querySelector('button[type="submit"]');

        if (!contentInput || !contentInput.value.trim()) {
          App.toast('Please write something in your post.', 'error');
          return;
        }

        submitBtn.disabled = true;
        submitBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Posting...';

        const formData = new FormData();
        formData.append('content', contentInput.value.trim());
        if (fileInput && fileInput.files.length > 0) {
          formData.append('file', fileInput.files[0]);
        }

        try {
          const res = await fetch('/api/feed/create', {
            method: 'POST',
            body: formData
          });
          const data = await res.json();
          if (data.success) {
            App.toast('Post published successfully!', 'success');
            modal.classList.remove('show');
            form.reset();
            await this.loadPosts();
          } else {
            App.toast(data.error || 'Failed to publish post', 'error');
          }
        } catch (e) {
          App.toast('Network error creating post', 'error');
        } finally {
          submitBtn.disabled = false;
          submitBtn.innerHTML = '<i class="fa-solid fa-paper-plane" aria-hidden="true"></i> Publish post';
        }
      });
    }
  }
};
