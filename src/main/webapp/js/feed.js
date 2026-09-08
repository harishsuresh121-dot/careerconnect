/**
 * CareerConnect - News Feed & Posts Module with Full Post Sharing
 */
const Feed = {
  postsMap: {},

  async init() {
    await this.loadSidebarProfile();
    await this.loadPosts();
    this.setupPostModal();
    this.setupShareModal();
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
        if (avatarEl && p.image) {
          avatarEl.src = p.image.startsWith('http') ? p.image : 'images/' + p.image;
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
      feedContainer.innerHTML = '<div style="text-align:center;padding:40px;color:var(--text-muted);"><i class="fa-solid fa-spinner fa-spin fa-2x"></i><p style="margin-top:10px;">Loading your updates...</p></div>';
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
          <div class="card card-padded" style="text-align:center;padding:40px;">
            <i class="fa-solid fa-newspaper" style="font-size:36px;color:var(--primary);margin-bottom:12px;"></i>
            <h3>No posts in your feed yet</h3>
            <p style="color:var(--text-muted);margin-top:6px;">Be the first to share an update, or connect with colleagues to see their posts!</p>
          </div>
        `;
      }
    } catch (e) {
      feedContainer.innerHTML = '<div class="card card-padded" style="color:var(--danger);text-align:center;">Failed to load feed. Please refresh.</div>';
    }
  },

  renderPostCard(p) {
    const avatar = p.authorAvatar && p.authorAvatar.trim() !== ''
      ? (p.authorAvatar.startsWith('http') ? p.authorAvatar : 'images/' + p.authorAvatar)
      : 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80';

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
            <span>${p.fileUrl}</span>
          </div>
          <a href="files/${p.fileUrl}" target="_blank" class="btn btn-secondary btn-sm">
            <i class="fa-solid fa-download"></i> View / Download
          </a>
        </div>
      `;
    }

    const commentsHtml = p.comments && p.comments.length > 0
      ? p.comments.map(c => `
          <div class="comment-bubble">
            <div class="comment-author-name">${c.authorName}</div>
            <div class="comment-text">${c.commentText}</div>
            <small style="color:var(--text-muted);font-size:10px;">${c.formattedDate}</small>
          </div>
        `).join('')
      : '<p class="no-comments-text" style="color:var(--text-muted);font-size:12px;">No comments yet. Be the first to comment!</p>';

    return `
      <article class="post-card" id="post-${p.postId}">
        <header class="post-header">
          <div class="post-author-info">
            <a href="user_profile.html?userId=${p.userId}">
              <img src="${avatar}" class="post-author-avatar" alt="${p.authorName}" onerror="this.src='https://via.placeholder.com/48?text=User'" />
            </a>
            <div>
              <a href="user_profile.html?userId=${p.userId}" class="post-author-name">${p.authorName}</a>
              <div class="post-author-headline">${p.authorHeadline || 'Professional'}</div>
              <div class="post-timestamp"><i class="fa-regular fa-clock"></i> ${p.formattedDate}</div>
            </div>
          </div>
          ${isAuthor ? `
            <button class="btn btn-sm btn-secondary delete-post-btn" data-id="${p.postId}" title="Delete Post">
              <i class="fa-solid fa-trash-can" style="color:var(--danger);"></i>
            </button>
          ` : ''}
        </header>

        <div class="post-body">
          <div class="post-text" style="white-space:pre-line;">${p.content}</div>
          ${mediaHtml}
          ${fileHtml}
        </div>

        <div class="post-stats-bar">
          <span><i class="fa-solid fa-thumbs-up" style="color:var(--primary);"></i> <span class="like-count" id="like-count-${p.postId}">${p.likesCount}</span> likes</span>
          <span>${p.comments ? p.comments.length : 0} comments</span>
        </div>

        <div class="post-reactions-row">
          <button class="reaction-btn like-btn ${p.likedByCurrentUser ? 'liked' : ''}" data-id="${p.postId}">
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
            <input type="text" class="comment-input" id="comment-input-${p.postId}" placeholder="Add a comment..." />
            <button class="btn btn-primary btn-sm submit-comment-btn" data-id="${p.postId}">Post</button>
          </div>
          <div class="comments-list" id="comments-list-${p.postId}">
            ${commentsHtml}
          </div>
        </div>
      </article>
    `;
  },

  attachPostEvents() {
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
            const countEl = document.getElementById(`like-count-${postId}`);
            if (countEl) {
              let cur = parseInt(countEl.textContent || '0');
              countEl.textContent = data.liked ? cur + 1 : Math.max(0, cur - 1);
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
          box.style.display = box.style.display === 'none' ? 'block' : 'none';
        }
      });
    });

    // Share button
    document.querySelectorAll('.share-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        const postId = btn.getAttribute('data-id');
        this.openShareModal(postId);
      });
    });

    // Submit comment
    document.querySelectorAll('.submit-comment-btn').forEach(btn => {
      btn.addEventListener('click', async () => {
        const postId = btn.getAttribute('data-id');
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
              const cDiv = document.createElement('div');
              cDiv.className = 'comment-bubble';
              cDiv.innerHTML = `
                <div class="comment-author-name">${App.currentUser.name}</div>
                <div class="comment-text">${text}</div>
                <small style="color:var(--text-muted);font-size:10px;">Just now</small>
              `;
              list.appendChild(cDiv);
            }
            App.toast('Comment posted!', 'success');
          }
        } catch (e) {
          App.toast('Failed to post comment', 'error');
        }
      });
    });

    // Delete post
    document.querySelectorAll('.delete-post-btn').forEach(btn => {
      btn.addEventListener('click', async () => {
        if (!confirm('Are you sure you want to delete this post?')) return;
        const postId = btn.getAttribute('data-id');
        try {
          const form = new URLSearchParams();
          form.append('postId', postId);
          await fetch('/DeletePostServlet?postId=' + postId);
          const card = document.getElementById(`post-${postId}`);
          if (card) card.remove();
          App.toast('Post deleted', 'success');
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
    if (avatarEl) {
      avatarEl.src = post.authorAvatar && post.authorAvatar.trim() !== ''
        ? (post.authorAvatar.startsWith('http') ? post.authorAvatar : 'images/' + post.authorAvatar)
        : 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80';
    }
    if (contentEl) contentEl.textContent = post.content;

    // Build Share URLs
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

    // Direct Message Button
    const directMsgBtn = document.getElementById('sendDirectMsgBtn');
    if (directMsgBtn) {
      directMsgBtn.onclick = () => {
        window.location.href = `messages.html?sharePostId=${postId}`;
      };
    }

    // Copy Link Button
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
          submitBtn.innerHTML = 'Post';
        }
      });
    }
  }
};
