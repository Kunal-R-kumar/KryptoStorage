import fs from 'fs/promises';
import path from 'path';
import { nanoid } from 'nanoid';

const uploadDir = path.resolve('uploads/encrypted');

export async function uploadLocal(buffer, originalName) {
  await fs.mkdir(uploadDir, { recursive: true });
  const publicId = `${Date.now()}-${nanoid()}-${originalName.replace(/[^a-zA-Z0-9._-]/g, '_')}.enc`;
  const filePath = path.join(uploadDir, publicId);
  await fs.writeFile(filePath, buffer);
  return { url: `/api/files/${publicId}`, publicId, driver: 'local' };
}

export async function downloadLocal(publicId) {
  return fs.readFile(path.join(uploadDir, path.basename(publicId)));
}

export async function deleteLocal(publicId) {
  await fs.unlink(path.join(uploadDir, path.basename(publicId))).catch(() => {});
}
