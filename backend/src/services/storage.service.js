import fs from 'node:fs/promises';
import path from 'node:path';
import { env } from '../config/env.js';

/**
 * Storage abstraction (local disk by default; swap implementation for S3/R2 in production).
 */
export function getPublicFileUrl(relativePath) {
  const clean = String(relativePath || '').replace(/\\/g, '/').replace(/^\/+/, '');
  return `/uploads/${clean}`;
}

export async function deleteLocalUploadIfExists(publicUrl) {
  if (!publicUrl || !publicUrl.startsWith('/uploads/')) return;
  const relativePath = publicUrl.replace(/^\/uploads\//, '');
  const fullPath = path.resolve(env.uploadPath, relativePath);

  // Guard against path traversal
  if (!fullPath.startsWith(env.uploadPath)) return;

  try {
    await fs.unlink(fullPath);
  } catch {
    // ignore missing file
  }
}
