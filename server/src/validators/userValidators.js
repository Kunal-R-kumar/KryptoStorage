import { query, body } from 'express-validator';

export const searchUsersValidator = [query('q').trim().isLength({ min: 2, max: 80 })];

export const updateProfileValidator = [
  body('fullName').optional().trim().isLength({ min: 2, max: 120 }),
  body('profileImage').optional().isURL()
];
