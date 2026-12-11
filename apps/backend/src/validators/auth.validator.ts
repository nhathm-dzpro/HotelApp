import { loginSchema, registerSchema } from '@hotel-booking/shared';
import { validateBody } from '../middlewares/validate.middleware';

export const validateRegister = validateBody(registerSchema);
export const validateLogin = validateBody(loginSchema);
