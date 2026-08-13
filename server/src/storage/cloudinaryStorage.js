import cloudinaryModule from 'cloudinary';
import { env } from '../config/env.js';
import { uploadLocal, downloadLocal, deleteLocal } from './localStorage.js';

const cloudinary = cloudinaryModule.v2;

if (env.cloudinary.cloudName) {
  cloudinary.config({
    cloud_name: env.cloudinary.cloudName,
    api_key: env.cloudinary.apiKey,
    api_secret: env.cloudinary.apiSecret,
    secure: true
  });
}

export async function uploadEncrypted(buffer, originalName) {
  if (env.storageDriver !== 'cloudinary' || !env.cloudinary.cloudName) {
    return uploadLocal(buffer, originalName);
  }

  const result = await new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { resource_type: 'raw', folder: 'kryptostorage/encrypted', public_id: `${Date.now()}-${originalName}.enc` },
      (error, uploaded) => (error ? reject(error) : resolve(uploaded))
    );
    stream.end(buffer);
  });

  return { url: result.secure_url, publicId: result.public_id, driver: 'cloudinary' };
}

export async function downloadEncrypted(audioFile) {
  if (audioFile.storageDriver === 'local') return downloadLocal(audioFile.storagePublicId);
  const response = await fetch(audioFile.encryptedFileURL);
  if (!response.ok) throw new Error('Unable to download encrypted file');
  return Buffer.from(await response.arrayBuffer());
}

export async function deleteEncrypted(audioFile) {
  if (audioFile.storageDriver === 'local') return deleteLocal(audioFile.storagePublicId);
  await cloudinary.uploader.destroy(audioFile.storagePublicId, { resource_type: 'raw' });
}
