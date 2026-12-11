import { createReviewSchema } from '@hotel-booking/shared';
import { validateBody } from '../middlewares/validate.middleware';

export const validateCreateReview = validateBody(createReviewSchema);
