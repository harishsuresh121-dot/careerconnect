const { normalizeAvatarImage } = require('../helpers');

function serializeUserSummary(u) {
  if (!u) return null;
  const rawUserId = u.userId ?? u.user_id;
  return {
    userId: rawUserId === undefined || rawUserId === null ? 0 : Number(rawUserId),
    name: u.name || '',
    email: u.email || '',
    headline: u.headline || '',
    avatar: normalizeAvatarImage(u.avatar || u.image || ''),
    location: u.location || '',
    connectionCount: Number(u.connectionCount ?? u.connection_count ?? 0)
  };
}

module.exports = {
  serializeUserSummary
};
