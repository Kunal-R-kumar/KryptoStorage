import { Router } from 'express';
import * as auth from '../controllers/authController.js';
import { requireAuth } from '../middlewares/auth.js';
import { authLimiter } from '../middlewares/security.js';
import { validate } from '../middlewares/validate.js';
import { changePasswordValidator, loginValidator, registerValidator, resetValidator } from '../validators/authValidators.js';

export const authRouter = Router();

authRouter.post('/register', authLimiter, registerValidator, validate, auth.register);
authRouter.post('/login', authLimiter, loginValidator, validate, auth.login);
authRouter.post('/logout', requireAuth, auth.logout);
authRouter.post('/logout-all', requireAuth, auth.logoutAll);
authRouter.post('/refresh', auth.refresh);
authRouter.post('/forgot-password', authLimiter, loginValidator.slice(0, 1), validate, auth.forgotPassword);
authRouter.post('/reset-password', authLimiter, resetValidator, validate, auth.resetPassword);
authRouter.post('/change-password', requireAuth, changePasswordValidator, validate, auth.changePassword);
authRouter.delete('/account', requireAuth, auth.deleteAccount);
