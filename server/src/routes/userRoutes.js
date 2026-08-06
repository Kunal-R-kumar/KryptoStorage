import { Router } from 'express';
import { me, searchUsers, updateMe } from '../controllers/userController.js';
import { requireAuth } from '../middlewares/auth.js';
import { validate } from '../middlewares/validate.js';
import { searchUsersValidator, updateProfileValidator } from '../validators/userValidators.js';

export const userRouter = Router();

userRouter.use(requireAuth);
userRouter.get('/me', me);
userRouter.put('/me', updateProfileValidator, validate, updateMe);
userRouter.get('/search', searchUsersValidator, validate, searchUsers);
