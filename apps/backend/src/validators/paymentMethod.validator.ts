import {
  initiateLinkPaymentMethodSchema,
  verifyLinkPaymentMethodSchema,
} from '@hotel-booking/shared';
import { validateBody } from '../middlewares/validate.middleware';

export const validateInitiateLink = validateBody(initiateLinkPaymentMethodSchema);
export const validateVerifyLink = validateBody(verifyLinkPaymentMethodSchema);
