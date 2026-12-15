import {
  adminCreateUserSchema,
  adminHotelSchema,
  adminPaymentConfigSchema,
  adminRoomSchema,
  adminUpdateBookingStatusSchema,
  adminUpdateUserSchema,
} from '@hotel-booking/shared';
import { validateBody } from '../middlewares/validate.middleware';

export const validateAdminUpdateBookingStatus = validateBody(adminUpdateBookingStatusSchema);
export const validateAdminHotel = validateBody(adminHotelSchema);
export const validateAdminRoom = validateBody(adminRoomSchema);
export const validateAdminCreateUser = validateBody(adminCreateUserSchema);
export const validateAdminUpdateUser = validateBody(adminUpdateUserSchema);
export const validateAdminPaymentConfig = validateBody(adminPaymentConfigSchema);
