import { randomUUID } from "node:crypto";
import { env } from "../config/env.js";
import { MysterySpellSession } from "../models/MysterySpellSession.js";
import { AppError } from "../utils/AppError.js";
import { compareSecret } from "../utils/crypto.js";
import { isMysterySpellConfigured, setMysteryVideosPrivacy } from "./youtubeService.js";

const ACCESS_DURATION_MS = 60 * 60 * 1000;
let expiryRun;

function requireConfiguration() {
  if (!isMysterySpellConfigured()) {
    throw new AppError("Mystery spell and YouTube OAuth settings are not configured", 503);
  }
}

export async function openMysterySpell(userId, magicspell) {
  requireConfiguration();
  if (!(await compareSecret(magicspell, env.mysterySpellHash))) {
    throw new AppError("The mystery spell did not match", 401);
  }

  const sessionId = randomUUID();
  const expiresAt = new Date(Date.now() + ACCESS_DURATION_MS);
  await MysterySpellSession.create({
    sessionId,
    userId,
    expiresAt,
  });

  let playlistVideos;
  try {
    playlistVideos = await setMysteryVideosPrivacy("unlisted");
  } catch (error) {
    await MysterySpellSession.deleteOne({ sessionId });
    if (!(await MysterySpellSession.exists({ expiresAt: { $gt: new Date() } }))) {
      await setMysteryVideosPrivacy("private").catch((rollbackError) => {
        console.error("Could not restore mystery videos after failed activation", rollbackError);
      });
    }
    throw error;
  }
  return {
    sessionId,
    expiresAt,
    playlistId: env.youtube.playlistId,
    playlistVideos,
  };
}

export async function closeMysterySpell(sessionId, userId) {
  const query = { sessionId };
  if (userId) query.userId = userId;
  const session = await MysterySpellSession.findOne(query);
  if (!session) return;

  const now = new Date();
  const anotherActiveSession = await MysterySpellSession.exists({
    sessionId: { $ne: sessionId },
    expiresAt: { $gt: now },
  });
  if (!anotherActiveSession) await setMysteryVideosPrivacy("private");

  await MysterySpellSession.deleteOne({ _id: session._id });
  await MysterySpellSession.deleteMany({ expiresAt: { $lte: now } });
}

export async function closeMysterySpellSessionsForUser(userId) {
  const now = new Date();
  const result = await MysterySpellSession.updateMany({ userId, expiresAt: { $gt: now } }, { $set: { expiresAt: now } });
  await expireMysterySpellSessions(now);
  return result.modifiedCount > 0;
}

async function expireSessions(now) {
  const expiredSessions = await MysterySpellSession.find({ expiresAt: { $lte: now } }).select("_id");
  if (expiredSessions.length === 0) return;

  const anotherActiveSession = await MysterySpellSession.exists({ expiresAt: { $gt: now } });
  if (!anotherActiveSession) await setMysteryVideosPrivacy("private");

  await MysterySpellSession.deleteMany({ expiresAt: { $lte: now } });
}

export function expireMysterySpellSessions(now = new Date()) {
  if (!expiryRun) {
    expiryRun = expireSessions(now).finally(() => {
      expiryRun = null;
    });
  }
  return expiryRun;
}

export function startMysterySpellExpiryWorker() {
  const expireAndLogFailures = () => {
    expireMysterySpellSessions().catch((error) => {
      console.error("Mystery spell expiry failed; it will be retried", error);
    });
  };
  expireAndLogFailures();
  const interval = setInterval(expireAndLogFailures, 15 * 1000);
  interval.unref();
}
