import { User } from "../models/User.js";
import { Share } from "../models/Share.js";
import { AudioFile } from "../models/AudioFile.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { AppError } from "../utils/AppError.js";
import { compareSecret, createUserKeyPair, decryptPrivateKey, encryptPrivateKey, hashSecret } from "../utils/crypto.js";
import { generateRecoveryPhrase } from "../utils/recoveryWords.js";
import { signAccessToken, signRefreshToken, tokenHash, verifyRefreshToken } from "../utils/tokens.js";
import { audit } from "../services/auditService.js";
import { closeMysterySpellSessionsForUser } from "../services/mysterySpellService.js";
import { deleteEncrypted } from "../storage/cloudinaryStorage.js";

function authPayload(user, refreshToken) {
  return {
    user,
    accessToken: signAccessToken(user),
    refreshToken,
  };
}

export const register = asyncHandler(async (req, res) => {
  const { fullName, email, password } = req.body;
  const existing = await User.findOne({ email });
  if (existing) throw new AppError("Email is already registered", 409);

  const recoveryPhrase = generateRecoveryPhrase();
  const keys = createUserKeyPair(password);
  const user = await User.create({
    fullName,
    email,
    passwordHash: await hashSecret(password),
    recoveryHash: await hashSecret(recoveryPhrase),
    publicKey: keys.publicKey,
    encryptedPrivateKey: keys.encryptedPrivateKey,
  });
  const refreshToken = signRefreshToken(user, user.tokenVersion);
  user.refreshTokenHash = tokenHash(refreshToken);
  await user.save();
  await audit(req, "auth.register", { email });
  res.status(201).json({ ...authPayload(user, refreshToken), recoveryPhrase });
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email }).select("+passwordHash");
  if (!user || !(await compareSecret(password, user.passwordHash))) throw new AppError("Invalid email or password", 401);
  const refreshToken = signRefreshToken(user, user.tokenVersion);
  user.refreshTokenHash = tokenHash(refreshToken);
  await user.save();
  await audit(req, "auth.login");
  res.json(authPayload(user, refreshToken));
});

export const logout = asyncHandler(async (req, res) => {
  if (req.user) {
    await closeMysterySpellSessionsForUser(req.user.id);
    req.user.refreshTokenHash = undefined;
    await req.user.save();
    await audit(req, "auth.logout");
  }
  res.status(204).send();
});

export const logoutAll = asyncHandler(async (req, res) => {
  await closeMysterySpellSessionsForUser(req.user.id);
  req.user.refreshTokenHash = undefined;
  req.user.tokenVersion += 1;
  await req.user.save();
  await audit(req, "auth.logout_all");
  res.status(204).send();
});

export const refresh = asyncHandler(async (req, res) => {
  const token = req.body.refreshToken;
  if (!token) throw new AppError("Refresh token required", 401);
  const payload = verifyRefreshToken(token);
  const user = await User.findById(payload.sub).select("+refreshTokenHash");
  if (!user || user.tokenVersion !== payload.tokenVersion || user.refreshTokenHash !== tokenHash(token)) {
    throw new AppError("Invalid refresh token", 401);
  }
  const mysterySessionClosed = await closeMysterySpellSessionsForUser(user.id);
  const nextRefreshToken = signRefreshToken(user, user.tokenVersion);
  user.refreshTokenHash = tokenHash(nextRefreshToken);
  await user.save();
  res.json({ ...authPayload(user, nextRefreshToken), mysterySessionClosed });
});

export const forgotPassword = asyncHandler(async (req, res) => {
  const user = await User.findOne({ email: req.body.email });
  if (user) await audit(req, "auth.forgot_password", { email: req.body.email });
  res.json({ message: "If an account exists, use your recovery phrase to reset the password." });
});

export const resetPassword = asyncHandler(async (req, res) => {
  const { email, recoveryPhrase, newPassword } = req.body;
  const user = await User.findOne({ email }).select("+recoveryHash");
  if (!user || !(await compareSecret(recoveryPhrase, user.recoveryHash))) throw new AppError("Invalid recovery details", 401);
  await closeMysterySpellSessionsForUser(user.id);
  const keys = createUserKeyPair(newPassword);
  user.passwordHash = await hashSecret(newPassword);
  user.encryptedPrivateKey = keys.encryptedPrivateKey;
  user.publicKey = keys.publicKey;
  user.tokenVersion += 1;
  await user.save();
  await audit(req, "auth.reset_password", { email });
  res.json({ message: "Password reset. Existing shares that used the previous key pair must be reshared." });
});

export const changePassword = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.id).select("+passwordHash +encryptedPrivateKey");
  if (!(await compareSecret(req.body.currentPassword, user.passwordHash)))
    throw new AppError("Current password is incorrect", 401);
  const privateKey = decryptPrivateKey(user.encryptedPrivateKey, req.body.currentPassword);
  await closeMysterySpellSessionsForUser(user.id);
  user.passwordHash = await hashSecret(req.body.newPassword);
  user.encryptedPrivateKey = encryptPrivateKey(privateKey, req.body.newPassword);
  user.tokenVersion += 1;
  await user.save();
  await audit(req, "auth.change_password");
  res.json({ message: "Password changed" });
});

export const deleteAccount = asyncHandler(async (req, res) => {
  await closeMysterySpellSessionsForUser(req.user.id);
  const files = await AudioFile.find({ owner: req.user.id });
  for (const file of files) await deleteEncrypted(file);
  await Share.deleteMany({ $or: [{ sender: req.user.id }, { receiver: req.user.id }] });
  await AudioFile.deleteMany({ owner: req.user.id });
  await User.findByIdAndDelete(req.user.id);
  await audit(req, "auth.delete_account");
  res.status(204).send();
});
