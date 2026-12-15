const crypto = require('crypto');
const Busboy = require('busboy');

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const LEGACY_BANNER_PATTERN = /^(?:images\/)?banner\d+\.png$/i;
const LEGACY_AVATAR_PATTERN = /^(?:images\/)?avatar\d+\.png$/i;

/**
 * Seeded cover images (banner1.png ... banner5.png) are legacy defaults.
 * Treat them as empty so the UI renders the flat deep-green cover instead.
 */
function normalizeBannerImage(value) {
  const raw = typeof value === 'string' ? value.trim() : '';
  if (!raw) return '';
  return LEGACY_BANNER_PATTERN.test(raw) ? '' : raw;
}

/**
 * Seeded avatar placeholders (avatar1.png ... avatar5.png) should fall back to
 * the CareerConnect default avatar while custom uploads remain untouched.
 */
function normalizeAvatarImage(value) {
  const raw = typeof value === 'string' ? value.trim() : '';
  if (!raw) return '';
  return LEGACY_AVATAR_PATTERN.test(raw) ? '' : raw;
}

/**
 * Format post/comment relative time identically to the frontend UI expectations.
 */
function formatRelativeDate(dateInput) {
  if (!dateInput) return '';
  const date = dateInput instanceof Date ? dateInput : new Date(dateInput);
  const diff = Date.now() - date.getTime();
  const minutes = Math.floor(diff / (60 * 1000));
  const hours = Math.floor(diff / (60 * 60 * 1000));
  const days = Math.floor(diff / (24 * 60 * 60 * 1000));

  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes}m ago`;
  if (hours < 24) return `${hours}h ago`;
  if (days < 7) return `${days}d ago`;
  return formatShortDate(date);
}

function formatShortDate(dateInput) {
  if (!dateInput) return '';
  const date = dateInput instanceof Date ? dateInput : new Date(dateInput);
  const dd = String(date.getDate()).padStart(2, '0');
  return `${MONTHS[date.getMonth()]} ${dd}, ${date.getFullYear()}`;
}

function formatMessageTime(dateInput) {
  if (!dateInput) return '';
  const date = dateInput instanceof Date ? dateInput : new Date(dateInput);
  let hours = date.getHours();
  const mins = String(date.getMinutes()).padStart(2, '0');
  const ampm = hours >= 12 ? 'PM' : 'AM';
  hours = hours % 12 || 12;
  return `${String(hours).padStart(2, '0')}:${mins} ${ampm}`;
}

/**
 * Normalize any database date value into an ISO string the browser can safely
 * convert into the viewer's own local time zone.
 */
function toIsoTimestamp(dateInput) {
  if (!dateInput) return '';
  const date = dateInput instanceof Date ? dateInput : new Date(dateInput);
  return Number.isNaN(date.getTime()) ? '' : date.toISOString();
}

/**
 * Parse multipart/form-data requests in memory (Vercel serverless compatible).
 */
function parseMultipart(req, maxBytes = 4 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    const fields = {};
    const files = {};
    const busboy = Busboy({
      headers: req.headers,
      limits: { fileSize: maxBytes, files: 2 }
    });

    busboy.on('field', (name, val) => {
      fields[name] = val;
    });

    busboy.on('file', (fieldname, stream, info) => {
      const { filename, mimeType } = info;
      const chunks = [];
      let total = 0;
      let truncated = false;

      stream.on('data', (chunk) => {
        total += chunk.length;
        if (total > maxBytes) {
          truncated = true;
        } else {
          chunks.push(chunk);
        }
      });

      stream.on('limit', () => {
        truncated = true;
      });

      stream.on('end', () => {
        if (!filename || truncated || chunks.length === 0) return;
        files[fieldname] = {
          fieldname,
          filename,
          mimeType: mimeType || 'application/octet-stream',
          buffer: Buffer.concat(chunks)
        };
      });
    });

    busboy.on('error', reject);
    busboy.on('finish', () => resolve({ fields, files }));
    req.pipe(busboy);
  });
}

function isImageFilename(filename = '') {
  return /\.(jpg|jpeg|png|gif|webp)$/i.test(filename);
}

/**
 * Store uploaded media in Supabase PostgreSQL `cc_media` and return a `db_<hex>` identifier.
 */
async function saveMediaToDb(callDbFn, fileObj) {
  if (!fileObj || !fileObj.buffer || fileObj.buffer.length === 0) return null;
  const mediaId = `db_${crypto.randomBytes(12).toString('hex')}`;
  await callDbFn('media_save', {
    id: mediaId,
    filename: fileObj.filename,
    contentType: fileObj.mimeType || 'application/octet-stream',
    dataBase64: fileObj.buffer.toString('base64')
  });
  return mediaId;
}

module.exports = {
  formatRelativeDate,
  formatShortDate,
  formatMessageTime,
  toIsoTimestamp,
  normalizeBannerImage,
  normalizeAvatarImage,
  parseMultipart,
  isImageFilename,
  saveMediaToDb
};
