import express from 'express';
import { requireAuth, requireSameOriginForCookies } from '../middleware/authMiddleware.js';
import {
  getNotificationPreferences,
  saveNotificationPreferences,
  saveUserAvatar,
  updateProfile,
} from '../services/profileService.js';
import { AppError } from '../utils/appError.js';

const router = express.Router();
const MAX_AVATAR_BYTES = 1.5 * 1024 * 1024; // 1.5 MB image limit
const MAX_MULTIPART_BYTES = 2 * 1024 * 1024;

function detectImageMime(buffer) {
  if (!buffer || buffer.length < 12) return null;
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47
  ) {
    return 'image/png';
  }
  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return 'image/jpeg';
  }
  // WEBP: RIFF....WEBP
  if (
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'image/webp';
  }
  return null;
}

function readRawBody(req, maxBytes) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;

    req.on('data', (chunk) => {
      total += chunk.length;
      if (total > maxBytes) {
        reject(new AppError(413, 'Profile photo must be 1.5 MB or smaller.', 'AVATAR_TOO_LARGE'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', () => reject(new AppError(400, 'Failed to read uploaded image.', 'UPLOAD_FAILED')));
  });
}

function extractMultipartFile(bodyBuffer, contentTypeHeader) {
  const match = /boundary=(?:"([^"]+)"|([^;\s]+))/i.exec(contentTypeHeader || '');
  if (!match) {
    throw new AppError(400, 'Invalid multipart image upload request.', 'INVALID_UPLOAD');
  }
  const boundary = Buffer.from(`--${match[1] || match[2]}`);
  const headerSep = Buffer.from('\r\n\r\n');

  let pos = bodyBuffer.indexOf(boundary);
  while (pos !== -1) {
    const partStart = pos + boundary.length;
    if (bodyBuffer.subarray(partStart, partStart + 2).toString('ascii') === '--') {
      break;
    }
    const headerStart = partStart + 2; // skip \r\n
    const headerEnd = bodyBuffer.indexOf(headerSep, headerStart);
    if (headerEnd === -1) break;

    const headerText = bodyBuffer.subarray(headerStart, headerEnd).toString('utf8');
    const dataStart = headerEnd + headerSep.length;
    const nextBoundary = bodyBuffer.indexOf(boundary, dataStart);
    if (nextBoundary === -1) break;

    // Trim trailing \r\n before next boundary
    const dataEnd = nextBoundary >= 2 ? nextBoundary - 2 : nextBoundary;

    if (/name="avatar"/i.test(headerText) && /filename=/i.test(headerText)) {
      return bodyBuffer.subarray(dataStart, dataEnd);
    }

    pos = nextBoundary;
  }

  throw new AppError(400, 'Please select a PNG, JPEG, or WebP image file.', 'MISSING_AVATAR_FILE');
}

router.use(requireAuth);

router.patch('/', requireSameOriginForCookies, (req, res, next) => {
  try {
    const user = updateProfile(req.user.id, req.body ?? {});
    return res.status(200).json({ user, message: 'Profile updated successfully.' });
  } catch (err) {
    return next(err);
  }
});

router.post('/avatar', requireSameOriginForCookies, async (req, res, next) => {
  try {
    const contentType = String(req.headers['content-type'] || '');
    if (!contentType.toLowerCase().includes('multipart/form-data')) {
      throw new AppError(400, 'Please upload a valid PNG, JPEG, or WebP image.', 'INVALID_UPLOAD');
    }

    const raw = await readRawBody(req, MAX_MULTIPART_BYTES);
    const fileBytes = extractMultipartFile(raw, contentType);

    if (fileBytes.length === 0) {
      throw new AppError(400, 'Uploaded image file is empty.', 'EMPTY_AVATAR_FILE');
    }
    if (fileBytes.length > MAX_AVATAR_BYTES) {
      throw new AppError(413, 'Profile photo must be 1.5 MB or smaller.', 'AVATAR_TOO_LARGE');
    }

    const mime = detectImageMime(fileBytes);
    if (!mime) {
      throw new AppError(
        400,
        'Only valid PNG, JPEG, or WebP images are accepted.',
        'UNSUPPORTED_IMAGE_TYPE',
      );
    }

    const dataUrl = `data:${mime};base64,${fileBytes.toString('base64')}`;
    saveUserAvatar(req.user.id, dataUrl);
    return res.status(200).json({ avatarUrl: dataUrl, message: 'Profile photo updated.' });
  } catch (err) {
    return next(err);
  }
});

router.get('/notifications', (req, res, next) => {
  try {
    const preferences = getNotificationPreferences(req.user.id);
    return res.status(200).json({ preferences });
  } catch (err) {
    return next(err);
  }
});

router.put('/notifications', requireSameOriginForCookies, (req, res, next) => {
  try {
    const preferences = saveNotificationPreferences(req.user.id, req.body ?? {});
    return res.status(200).json({ preferences, message: 'Notification preferences saved.' });
  } catch (err) {
    return next(err);
  }
});

export default router;
