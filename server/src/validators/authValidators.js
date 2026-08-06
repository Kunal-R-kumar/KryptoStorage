import { body } from 'express-validator';

export const registerValidator = [
  body('fullName').trim().isLength({ min: 2, max: 120 }),
  body('email').isEmail().normalizeEmail(),
  body('password').isStrongPassword({ minLength: 10, minNumbers: 1, minSymbols: 1, minUppercase: 1, minLowercase: 1 })
];

export const loginValidator = [
  body('email').isEmail().normalizeEmail(),
  body('password').isString().notEmpty()
];

export const resetValidator = [
  body('email').isEmail().normalizeEmail(),
  body('recoveryPhrase').isString().isLength({ min: 20 }),
  body('newPassword').isStrongPassword({ minLength: 10, minNumbers: 1, minSymbols: 1, minUppercase: 1, minLowercase: 1 })
];

export const changePasswordValidator = [
  body('currentPassword').isString().notEmpty(),
  body('newPassword').isStrongPassword({ minLength: 10, minNumbers: 1, minSymbols: 1, minUppercase: 1, minLowercase: 1 })
];
