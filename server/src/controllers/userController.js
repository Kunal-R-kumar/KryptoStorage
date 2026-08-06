import { User } from '../models/User.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const me = asyncHandler(async (req, res) => {
  res.json({ user: req.user });
});

export const updateMe = asyncHandler(async (req, res) => {
  const allowed = ['fullName', 'profileImage'];
  for (const key of allowed) {
    if (req.body[key] !== undefined) req.user[key] = req.body[key];
  }
  await req.user.save();
  res.json({ user: req.user });
});

export const searchUsers = asyncHandler(async (req, res) => {
  const q = req.query.q;
  const users = await User.find({
    _id: { $ne: req.user.id },
    $or: [{ fullName: new RegExp(q, 'i') }, { email: new RegExp(q, 'i') }]
  }).select('fullName email publicKey profileImage').limit(10);
  res.json({ users });
});
