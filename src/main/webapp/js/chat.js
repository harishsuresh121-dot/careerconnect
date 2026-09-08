/**
 * CareerConnect - Direct Messenger & Real-Time Chat
 */
const Chat = {
  activeReceiverId: null,
  pollTimer: null,

  async init(initialReceiverId = null) {
    await this.loadConversations(initialReceiverId);
    this.setupMessageForm();
  },

  async loadConversations(selectReceiverId = null) {
    const listEl = document.getElementById('chatThreadList');
    if (!listEl) return;

    try {
      const res = await fetch('/api/network/connections');
      const data = await res.json();

      if (data.success && data.connections && data.connections.length > 0) {
        listEl.innerHTML = data.connections.map(c => {
          const avatar = c.otherUserAvatar && c.otherUserAvatar.trim() !== ''
            ? (c.otherUserAvatar.startsWith('http') ? c.otherUserAvatar : 'images/' + c.otherUserAvatar)
            : 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80';

          return `
            <li class="chat-thread-item ${selectReceiverId == c.otherUserId ? 'active' : ''}" data-id="${c.otherUserId}" id="thread-${c.otherUserId}">
              <img src="${avatar}" class="thread-avatar" alt="${c.otherUserName}" onerror="this.src='https://via.placeholder.com/44?text=User'" />
              <div class="thread-details">
                <div class="thread-name">
                  <span>${c.otherUserName}</span>
                </div>
                <div class="thread-last-msg">${c.otherUserHeadline || 'Click to open conversation'}</div>
              </div>
            </li>
          `;
        }).join('');

        // Event listener for conversation selection
        listEl.querySelectorAll('.chat-thread-item').forEach(item => {
          item.addEventListener('click', () => {
            const uid = parseInt(item.getAttribute('data-id'));
            this.openThread(uid);
          });
        });

        // Auto-select first conversation or requested one
        const targetId = selectReceiverId ? selectReceiverId : data.connections[0].otherUserId;
        this.openThread(targetId);
      } else {
        listEl.innerHTML = '<p style="color:var(--text-muted);padding:20px;text-align:center;">No connections found. Connect with professionals to message them!</p>';
        document.getElementById('chatHeaderTitle').textContent = 'No Active Chat';
      }
    } catch (e) {
      console.error(e);
    }
  },

  async openThread(receiverId) {
    this.activeReceiverId = receiverId;

    // Highlight active thread item
    document.querySelectorAll('.chat-thread-item').forEach(i => i.classList.remove('active'));
    const activeItem = document.getElementById(`thread-${receiverId}`);
    if (activeItem) activeItem.classList.add('active');

    // Update URL without page reload
    window.history.replaceState(null, '', `messages.html?receiverId=${receiverId}`);

    // Fetch initial messages
    await this.fetchMessages();

    // Start 3-second live polling
    if (this.pollTimer) clearInterval(this.pollTimer);
    this.pollTimer = setInterval(() => this.fetchMessages(true), 3000);
  },

  async fetchMessages(isPolling = false) {
    if (!this.activeReceiverId) return;
    const bodyEl = document.getElementById('chatMessagesBody');
    if (!bodyEl) return;

    try {
      const res = await fetch(`/api/messages/thread?receiverId=${this.activeReceiverId}`);
      const data = await res.json();

      if (data.success) {
        if (data.receiver) {
          const titleEl = document.getElementById('chatHeaderTitle');
          const avatarEl = document.getElementById('chatHeaderAvatar');
          const headlineEl = document.getElementById('chatHeaderHeadline');

          if (titleEl) titleEl.textContent = data.receiver.name;
          if (headlineEl) headlineEl.textContent = data.receiver.headline || 'Professional';
          if (avatarEl && data.receiver.avatar) {
            avatarEl.src = data.receiver.avatar.startsWith('http') ? data.receiver.avatar : 'images/' + data.receiver.avatar;
          }
        }

        if (data.messages && data.messages.length > 0) {
          bodyEl.innerHTML = data.messages.map(m => {
            const isSent = m.senderId === App.currentUser.userId;
            let imgHtml = '';
            if (m.image && m.image.trim() !== '') {
              imgHtml = `<img src="chat_images/${m.image}" class="chat-msg-image" onclick="Chat.openImageModal('chat_images/${m.image}')" alt="Attachment" />`;
            }

            return `
              <div class="chat-bubble ${isSent ? 'sent' : 'received'}">
                ${m.content ? `<div>${m.content}</div>` : ''}
                ${imgHtml}
                <span class="chat-msg-time">${m.formattedTime}</span>
              </div>
            `;
          }).join('');

          if (!isPolling) {
            bodyEl.scrollTop = bodyEl.scrollHeight;
          }
        } else {
          bodyEl.innerHTML = `
            <div style="text-align:center;padding:40px;color:var(--text-muted);">
              <i class="fa-solid fa-comments" style="font-size:36px;color:var(--primary);margin-bottom:10px;"></i>
              <p>Say hello to start the conversation!</p>
            </div>
          `;
        }
      }
    } catch (e) {
      console.error(e);
    }
  },

  setupMessageForm() {
    const form = document.getElementById('chatComposerForm');
    if (form) {
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const input = document.getElementById('chatTextInput');
        const fileInput = document.getElementById('chatFileInput');
        const text = input ? input.value.trim() : '';

        if (!this.activeReceiverId) {
          App.toast('Select a conversation first', 'error');
          return;
        }

        if (!text && (!fileInput || fileInput.files.length === 0)) return;

        const formData = new FormData();
        formData.append('receiverId', this.activeReceiverId);
        formData.append('content', text);
        if (fileInput && fileInput.files.length > 0) {
          formData.append('photo', fileInput.files[0]);
        }

        if (input) input.value = '';
        if (fileInput) fileInput.value = '';

        try {
          const res = await fetch('/api/messages/send', {
            method: 'POST',
            body: formData
          });
          const data = await res.json();
          if (data.success) {
            await this.fetchMessages();
            const bodyEl = document.getElementById('chatMessagesBody');
            if (bodyEl) bodyEl.scrollTop = bodyEl.scrollHeight;
          }
        } catch (e) {
          App.toast('Failed to send message', 'error');
        }
      });
    }
  },

  openImageModal(src) {
    let modal = document.getElementById('chatImageLightbox');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'chatImageLightbox';
      modal.className = 'modal-backdrop';
      modal.innerHTML = `
        <div style="position:relative;max-width:90vw;max-height:90vh;">
          <button id="closeLightboxBtn" style="position:absolute;top:-40px;right:0;background:none;border:none;color:white;font-size:28px;cursor:pointer;">&times;</button>
          <img id="lightboxImg" style="max-width:90vw;max-height:85vh;border-radius:8px;object-fit:contain;" />
        </div>
      `;
      document.body.appendChild(modal);
      modal.querySelector('#closeLightboxBtn').addEventListener('click', () => modal.classList.remove('show'));
      modal.addEventListener('click', (e) => {
        if (e.target === modal) modal.classList.remove('show');
      });
    }
    document.getElementById('lightboxImg').src = src;
    modal.classList.add('show');
  }
};
