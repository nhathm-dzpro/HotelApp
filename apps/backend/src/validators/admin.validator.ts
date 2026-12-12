import {
  adminHotelSchema,
  adminRoomSchema,
  adminUpdateBookingStatusSchema,
  adminUpdateUserSchema,
} from '@hotel-booking/shared';
import { validateBody } from '../middlewares/validate.middleware';

export const validateAdminUpdateBookingStatus = validateBody(adminUpdateBookingStatusSchema);
export const validateAdminHotel = validateBody(adminHotelSchema);
export const validateAdminRoom = validateBody(adminRoomSchema);
export const validateAdminUpdateUser = validateBody(adminUpdateUserSchema);
