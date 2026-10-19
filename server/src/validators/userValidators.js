import { query, body } from 'express-validator';

export const searchUsersValidator = [query('q').trim().isLength({ min: 2, max: 80 })];

export const updateProfileValidator = [
  body('fullName').optional().trim().isLength({ min: 2, max: 120 }),
  body('profileImage').optional().isURL()
];

export const openMysterySpellValidator = [
  body('magicspell').isString().isLength({ min: 1, max: 256 })
];

export const closeMysterySpellValidator = [
  body('sessionId').isUUID()
];
