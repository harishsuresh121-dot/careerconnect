const { formatRelativeDate, normalizeAvatarImage } = require('../helpers');

/**
 * Format PostgreSQL feed rows + comment rows into the frontend API structure.
 */
function hydrateFeedRows(posts = [], comments = []) {
  const commentsByPost = new Map();
  for (const c of comments) {
    const postId = Number(c.post_id);
    const formatted = {
      commentId: Number(c.comment_id),
      postId,
      userId: Number(c.user_id),
      authorName: c.author_name || 'Member',
      authorHeadline: c.author_headline || 'Professional',
      authorAvatar: normalizeAvatarImage(c.author_avatar || ''),
      commentText: c.comment_text || '',
      formattedDate: formatRelativeDate(c.created_at)
    };
    if (!commentsByPost.has(postId)) commentsByPost.set(postId, []);
    commentsByPost.get(postId).push(formatted);
  }

  return posts.map((p) => {
    const postId = Number(p.post_id);
    return {
      postId,
      userId: Number(p.user_id),
      authorName: p.author_name || 'Member',
      authorHeadline: p.author_headline || '',
      authorAvatar: normalizeAvatarImage(p.author_avatar || ''),
      content: p.content || '',
      image: p.image || '',
      fileUrl: p.file_url || '',
      formattedDate: formatRelativeDate(p.post_date),
      likesCount: Number(p.likes_count || 0),
      likedByCurrentUser: Boolean(p.liked_by_me),
      comments: commentsByPost.get(postId) || []
    };
  });
}

module.exports = {
  hydrateFeedRows
};
