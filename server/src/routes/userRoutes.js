import { Router } from 'express';
import { me, searchUsers, updateMe } from '../controllers/userController.js';
import { closeMysterySpellController, openMysterySpellController } from '../controllers/mysterySpellController.js';
import { requireAuth } from '../middlewares/auth.js';
import { mysterySpellLimiter } from '../middlewares/security.js';
import { validate } from '../middlewares/validate.js';
import {
  closeMysterySpellValidator,
  openMysterySpellValidator,
  searchUsersValidator,
  updateProfileValidator
} from '../validators/userValidators.js';

export const userRouter = Router();

userRouter.post('/me/mystery-spell/close', closeMysterySpellValidator, validate, closeMysterySpellController);
userRouter.use(requireAuth);
userRouter.get('/me', me);
userRouter.put('/me', updateProfileValidator, validate, updateMe);
userRouter.get('/search', searchUsersValidator, validate, searchUsers);
userRouter.post('/me/mystery-spell/open', mysterySpellLimiter, openMysterySpellValidator, validate, openMysterySpellController);
