import { body, param, query } from 'express-validator';

export const idParam = [param('id').isMongoId()];
export const audioIdParam = [param('audioId').isMongoId()];

export const listAudioValidator = [
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 100 }),
  query('sort').optional().isIn(['newest', 'oldest', 'name', 'size']),
  query('q').optional().trim().isLength({ max: 80 })
];

export const decryptValidator = [
  body('shareId').optional().isMongoId(),
  body('audioId').optional().isMongoId(),
  body('password').optional().isString()
];

export const shareValidator = [
  body('audioId').isMongoId(),
  body('receiverEmail').isEmail().normalizeEmail(),
  body('permission').optional().isIn(['listen', 'download']),
  body('password').optional().isString()
];

export const permissionValidator = [
  body('permission').isIn(['listen', 'download'])
];
