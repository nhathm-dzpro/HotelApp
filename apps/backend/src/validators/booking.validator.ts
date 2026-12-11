import { createBookingSchema } from '@hotel-booking/shared';
import { validateBody } from '../middlewares/validate.middleware';

export const validateCreateBooking = validateBody(createBookingSchema);
