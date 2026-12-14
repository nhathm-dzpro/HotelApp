import { Router } from 'express';
import * as userController from '../controllers/user.controller';
import { authMiddleware } from '../middlewares/auth.middleware';
import {
  validateChangePassword,
  validateDeleteAccount,
  validateUpdateProfile,
} from '../validators/auth.validator';

const router = Router();

router.get('/me', authMiddleware, userController.getProfile);
router.patch('/me', authMiddleware, validateUpdateProfile, userController.updateProfile);
router.patch(
  '/change-password',
  authMiddleware,
  validateChangePassword,
  userController.changePassword,
);
router.delete('/me', authMiddleware, validateDeleteAccount, userController.deleteAccount);

export default router;
