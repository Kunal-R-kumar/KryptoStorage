import { Router } from 'express';
import { decryptAudio, deleteAudio, getAudio, listAudio, uploadAudio } from '../controllers/audioController.js';
import { requireAuth } from '../middlewares/auth.js';
import { upload } from '../middlewares/upload.js';
import { validate } from '../middlewares/validate.js';
import { decryptValidator, idParam, listAudioValidator } from '../validators/audioValidators.js';

export const audioRouter = Router();

audioRouter.use(requireAuth);
audioRouter.post('/upload', upload.array('audio', 20), uploadAudio);
audioRouter.get('/', listAudioValidator, validate, listAudio);
audioRouter.post('/decrypt', decryptValidator, validate, decryptAudio);
audioRouter.get('/:id', idParam, validate, getAudio);
audioRouter.delete('/:id', idParam, validate, deleteAudio);
