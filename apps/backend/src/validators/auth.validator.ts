import {
  changePasswordSchema,
  deleteAccountSchema,
  loginSchema,
  registerSchema,
  updateProfileSchema,
} from '@hotel-booking/shared';
import { validateBody } from '../middlewares/validate.middleware';

export const validateRegister = validateBody(registerSchema);
export const validateLogin = validateBody(loginSchema);
export const validateUpdateProfile = validateBody(updateProfileSchema);
export const validateChangePassword = validateBody(changePasswordSchema);
export const validateDeleteAccount = validateBody(deleteAccountSchema);
