import { asyncHandler } from '../utils/asyncHandler.js';
import { closeMysterySpell, openMysterySpell } from '../services/mysterySpellService.js';

export const openMysterySpellController = asyncHandler(async (req, res) => {
  const access = await openMysterySpell(req.user.id, req.body.magicspell);
  res.json(access);
});

export const closeMysterySpellController = asyncHandler(async (req, res) => {
  await closeMysterySpell(req.body.sessionId, req.user?.id);
  res.status(204).end();
});
