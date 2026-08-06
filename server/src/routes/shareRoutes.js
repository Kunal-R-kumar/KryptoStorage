import { Router } from 'express';
import { applyPermissionToAudioShares, createShare, deleteShare, receivedShares, sentShares, stopSharingAudio, updateSharePermission } from '../controllers/shareController.js';
import { requireAuth } from '../middlewares/auth.js';
import { validate } from '../middlewares/validate.js';
import { audioIdParam, idParam, permissionValidator, shareValidator } from '../validators/audioValidators.js';

export const shareRouter = Router();

shareRouter.use(requireAuth);
shareRouter.post('/', shareValidator, validate, createShare);
shareRouter.get('/received', receivedShares);
shareRouter.get('/sent', sentShares);
shareRouter.patch('/audio/:audioId/permission', audioIdParam, permissionValidator, validate, applyPermissionToAudioShares);
shareRouter.delete('/audio/:audioId', audioIdParam, validate, stopSharingAudio);
shareRouter.patch('/:id', idParam, permissionValidator, validate, updateSharePermission);
shareRouter.delete('/:id', idParam, validate, deleteShare);
