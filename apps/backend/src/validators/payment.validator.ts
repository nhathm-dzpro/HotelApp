import { confirmPaymentSchema, createPaymentUrlSchema } from '@hotel-booking/shared';
import { validateBody } from '../middlewares/validate.middleware';

export const validateCreatePaymentUrl = validateBody(createPaymentUrlSchema);
export const validateConfirmPayment = validateBody(confirmPaymentSchema);
