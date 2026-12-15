import { Router } from 'express';
import * as authController from '../controllers/auth.controller';
import { authMiddleware } from '../middlewares/auth.middleware';
import {
  validateLogin,
  validateRegister,
  validateUploadKyc,
} from '../validators/auth.validator';

const router = Router();

router.post('/upload-kyc', validateUploadKyc, authController.uploadKyc);
router.post('/register', validateRegister, authController.register);
router.post('/login', validateLogin, authController.login);
router.get('/me', authMiddleware, authController.getMe);

export default router;
