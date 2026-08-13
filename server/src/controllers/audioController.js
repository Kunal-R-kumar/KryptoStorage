import { AudioFile } from '../models/AudioFile.js';
import { Share } from '../models/Share.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { AppError } from '../utils/AppError.js';
import { decryptAudioBuffer, decryptKeyWithPrivateKey, decryptPrivateKey, encryptAudioBuffer } from '../utils/crypto.js';
import { uploadEncrypted, downloadEncrypted, deleteEncrypted } from '../storage/cloudinaryStorage.js';
import { audit } from '../services/auditService.js';

function listOptions(req) {
  const page = Number(req.query.page || 1);
  const limit = Number(req.query.limit || 12);
  const sortMap = { newest: '-createdAt', oldest: 'createdAt', name: 'originalName', size: '-size' };
  return { page, limit, sort: sortMap[req.query.sort] || '-createdAt' };
}

async function createEncryptedFile(req, file) {
  const encrypted = encryptAudioBuffer(file.buffer);
  let audio;
  let stored;

  try {
    stored = await uploadEncrypted(encrypted.encrypted, file.originalname);
    audio = await AudioFile.create({
      owner: req.user.id,
      originalName: file.originalname,
      encryptedFileURL: stored.url,
      storagePublicId: stored.publicId,
      storageDriver: stored.driver,
      size: file.size,
      mimeType: file.mimetype,
      iv: encrypted.iv,
      authTag: encrypted.tag
    });
    await Share.create({
      audio: audio.id,
      sender: req.user.id,
      receiver: req.user.id,
      encryptedAESKey: encrypted.aesKey.toString('base64'),
      permission: 'download'
    });
    await audit(req, 'audio.upload', { audio: audio.id });
    return audio;
  } catch (error) {
    if (audio) await audio.deleteOne().catch(() => {});
    if (stored) await deleteEncrypted({ storageDriver: stored.driver, storagePublicId: stored.publicId }).catch(() => {});
    throw error;
  }
}

export const uploadAudio = asyncHandler(async (req, res) => {
  const files = req.files?.length ? req.files : req.file ? [req.file] : [];
  if (!files.length) throw new AppError('At least one audio, image, or video file is required', 400);

  const items = [];
  try {
    for (const file of files) {
      items.push(await createEncryptedFile(req, file));
    }
  } catch (error) {
    await Promise.all(items.map(async (audio) => {
      await Share.deleteMany({ audio: audio.id }).catch(() => {});
      await deleteEncrypted(audio).catch(() => {});
      await audio.deleteOne().catch(() => {});
    }));
    throw error;
  }

  res.status(201).json({
    audio: items[0],
    items,
    count: items.length
  });
});

export const listAudio = asyncHandler(async (req, res) => {
  const { page, limit, sort } = listOptions(req);
  const filter = { owner: req.user.id, deleted: false };
  if (req.query.q) filter.originalName = new RegExp(req.query.q, 'i');
  const [items, total] = await Promise.all([
    AudioFile.find(filter).sort(sort).skip((page - 1) * limit).limit(limit),
    AudioFile.countDocuments(filter)
  ]);
  res.json({ items, page, total, pages: Math.ceil(total / limit) });
});

export const getAudio = asyncHandler(async (req, res) => {
  const audio = await AudioFile.findOne({ _id: req.params.id, deleted: false }).populate('owner', 'fullName email');
  if (!audio) throw new AppError('File not found', 404);
  const currentShare = await Share.findOne({ audio: audio.id, receiver: req.user.id, receiverDeleted: false })
    .populate('sender', 'fullName email profileImage')
    .populate('receiver', 'fullName email profileImage');
  const receivers = audio.owner.id === req.user.id
    ? await Share.find({ audio: audio.id, receiver: { $ne: req.user.id }, senderDeleted: false })
      .populate('receiver', 'fullName email profileImage')
      .populate('sender', 'fullName email profileImage')
      .sort('-createdAt')
    : [];
  const allowed = audio.owner.id === req.user.id || currentShare;
  if (!allowed) throw new AppError('Access denied', 403);
  res.json({ audio, share: currentShare, receivers });
});

export const deleteAudio = asyncHandler(async (req, res) => {
  const audio = await AudioFile.findOne({ _id: req.params.id, owner: req.user.id, deleted: false });
  if (!audio) throw new AppError('File not found', 404);
  await Share.deleteMany({ audio: audio.id });
  await deleteEncrypted(audio);
  await audio.deleteOne();
  await audit(req, 'audio.delete', { audio: audio.id });
  res.status(204).send();
});

export const decryptAudio = asyncHandler(async (req, res) => {
  const share = req.body.shareId
    ? await Share.findOne({ _id: req.body.shareId, receiver: req.user.id, receiverDeleted: false }).populate('audio')
    : await Share.findOne({ audio: req.body.audioId, receiver: req.user.id, receiverDeleted: false }).populate('audio');
  if (!share || !share.audio || share.audio.deleted) throw new AppError('Shared file not found', 404);
  const user = await req.user.constructor.findById(req.user.id).select('+encryptedPrivateKey');
  let aesKeyBase64 = share.encryptedAESKey;
  if (share.sender.toString() !== req.user.id || share.receiver.toString() !== req.user.id) {
    if (!req.body.password) throw new AppError('Password is required to unlock your private key', 400);
    const privateKey = decryptPrivateKey(user.encryptedPrivateKey, req.body.password);
    aesKeyBase64 = decryptKeyWithPrivateKey(share.encryptedAESKey, privateKey);
  }
  const encryptedBuffer = await downloadEncrypted(share.audio);
  const plain = decryptAudioBuffer(encryptedBuffer, aesKeyBase64, share.audio.iv, share.audio.authTag);
  share.viewed = true;
  await share.save();
  await audit(req, 'audio.decrypt', { audio: share.audio.id });
  res.setHeader('Content-Type', share.audio.mimeType);
  res.setHeader('Content-Disposition', `attachment; filename="${share.audio.originalName.replace(/"/g, '')}"`);
  res.send(plain);
});
