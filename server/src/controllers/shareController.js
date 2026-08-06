import { AudioFile } from '../models/AudioFile.js';
import { Share } from '../models/Share.js';
import { User } from '../models/User.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { AppError } from '../utils/AppError.js';
import { decryptKeyWithPrivateKey, decryptPrivateKey, encryptKeyForPublicKey } from '../utils/crypto.js';
import { audit } from '../services/auditService.js';

export const createShare = asyncHandler(async (req, res) => {
  const audio = await AudioFile.findOne({ _id: req.body.audioId, deleted: false });
  if (!audio) throw new AppError('Audio not found', 404);
  const receiver = await User.findOne({ email: req.body.receiverEmail });
  if (!receiver) throw new AppError('Recipient not found', 404);

  const isOwner = audio.owner.toString() === req.user.id;
  const senderShare = await Share.findOne({ audio: audio.id, receiver: req.user.id, receiverDeleted: false });
  if (!isOwner && !senderShare) throw new AppError('Access denied', 403);
  if (!isOwner && senderShare.permission !== 'download') {
    throw new AppError('This share can be played but not re-shared', 403);
  }

  let aesKeyBase64 = senderShare?.encryptedAESKey;
  if (!isOwner) {
    if (!req.body.password) throw new AppError('Password is required to re-share this encrypted file', 400);
    const sender = await User.findById(req.user.id).select('+encryptedPrivateKey');
    const privateKey = decryptPrivateKey(sender.encryptedPrivateKey, req.body.password);
    aesKeyBase64 = decryptKeyWithPrivateKey(senderShare.encryptedAESKey, privateKey);
  }

  const encryptedAESKey = receiver.id === req.user.id
    ? aesKeyBase64
    : encryptKeyForPublicKey(Buffer.from(aesKeyBase64, 'base64'), receiver.publicKey);
  const share = await Share.findOneAndUpdate(
    { audio: audio.id, receiver: receiver.id },
    {
      sender: req.user.id,
      encryptedAESKey,
      permission: req.body.permission || 'listen',
      viewed: false,
      senderDeleted: false,
      receiverDeleted: false
    },
    { new: true, upsert: true, runValidators: true }
  ).populate('receiver', 'fullName email profileImage').populate('audio');
  await audit(req, 'share.create', { audio: audio.id, receiver: receiver.id });
  res.status(201).json({ share });
});

export const receivedShares = asyncHandler(async (req, res) => {
  const shares = await Share.find({ receiver: req.user.id, sender: { $ne: req.user.id }, receiverDeleted: false })
    .populate('sender', 'fullName email profileImage')
    .populate('audio')
    .sort('-createdAt');
  res.json({ shares: shares.filter((share) => share.audio && !share.audio.deleted) });
});

export const sentShares = asyncHandler(async (req, res) => {
  const shares = await Share.find({ sender: req.user.id, receiver: { $ne: req.user.id }, senderDeleted: false })
    .populate('receiver', 'fullName email profileImage')
    .populate('audio')
    .sort('-createdAt');
  res.json({ shares: shares.filter((share) => share.audio && !share.audio.deleted) });
});

export const updateSharePermission = asyncHandler(async (req, res) => {
  const share = await Share.findOne({ _id: req.params.id, senderDeleted: false, receiverDeleted: false })
    .populate('receiver', 'fullName email profileImage')
    .populate('audio');
  if (!share) throw new AppError('Share not found', 404);
  const isSender = share.sender.toString() === req.user.id;
  const isOwner = share.audio.owner.toString() === req.user.id;
  if (!isSender && !isOwner) throw new AppError('Access denied', 403);
  share.permission = req.body.permission;
  await share.save();
  await audit(req, 'share.permission_update', { share: share.id, permission: req.body.permission });
  res.json({ share });
});

export const applyPermissionToAudioShares = asyncHandler(async (req, res) => {
  const audio = await AudioFile.findOne({ _id: req.params.audioId, deleted: false });
  if (!audio) throw new AppError('Audio not found', 404);
  const isOwner = audio.owner.toString() === req.user.id;
  const result = await Share.updateMany(
    {
      audio: audio.id,
      ...(isOwner ? {} : { sender: req.user.id }),
      receiver: { $ne: req.user.id },
      senderDeleted: false,
      receiverDeleted: false
    },
    { permission: req.body.permission }
  );
  await audit(req, 'share.permission_apply_all', { audio: audio.id, permission: req.body.permission, modified: result.modifiedCount });
  res.json({ message: `Updated ${result.modifiedCount} receiver${result.modifiedCount === 1 ? '' : 's'}.`, modified: result.modifiedCount });
});

export const stopSharingAudio = asyncHandler(async (req, res) => {
  const audio = await AudioFile.findOne({ _id: req.params.audioId, deleted: false });
  if (!audio) throw new AppError('Audio not found', 404);
  const isOwner = audio.owner.toString() === req.user.id;
  const result = await Share.deleteMany({
    audio: audio.id,
    ...(isOwner ? {} : { sender: req.user.id }),
    receiver: { $ne: req.user.id }
  });
  await audit(req, 'share.stop_audio', { audio: audio.id, deleted: result.deletedCount });
  res.json({ message: `Removed access for ${result.deletedCount} receiver${result.deletedCount === 1 ? '' : 's'}.`, deleted: result.deletedCount });
});

export const deleteShare = asyncHandler(async (req, res) => {
  const share = await Share.findOne({ _id: req.params.id, $or: [{ sender: req.user.id }, { receiver: req.user.id }] }).populate('audio');
  if (!share) {
    const ownedShare = await Share.findById(req.params.id).populate('audio');
    if (ownedShare?.audio?.owner?.toString() === req.user.id) {
      await ownedShare.deleteOne();
      await audit(req, 'share.revoke_owner', { share: req.params.id });
      return res.status(204).send();
    }
  }
  if (!share) throw new AppError('Share not found', 404);
  const scope = req.query.scope || 'me';
  const isSender = share.sender.toString() === req.user.id;
  const isReceiver = share.receiver.toString() === req.user.id;
  const isOwner = share.audio.owner.toString() === req.user.id;

  if (scope === 'everyone') {
    if (!isSender && !isOwner) throw new AppError('Only the sender or owner can delete a share for everyone', 403);
    await share.deleteOne();
  } else if (isSender) {
    share.senderDeleted = true;
    await share.save();
  } else if (isReceiver) {
    share.receiverDeleted = true;
    await share.save();
  }

  await audit(req, scope === 'everyone' ? 'share.delete_everyone' : 'share.delete_me', { share: req.params.id });
  res.status(204).send();
});
