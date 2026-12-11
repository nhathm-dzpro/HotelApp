import { Router } from 'express';
import * as userController from '../controllers/user.controller';
import { authMiddleware } from '../middlewares/auth.middleware';
import { validateUpdateProfile } from '../validators/auth.validator';

const router = Router();

router.get('/me', authMiddleware, userController.getProfile);
router.patch('/me', authMiddleware, validateUpdateProfile, userController.updateProfile);

export default router;
