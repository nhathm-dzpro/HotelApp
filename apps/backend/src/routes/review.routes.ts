import { Router } from 'express';
import * as reviewController from '../controllers/review.controller';
import { authMiddleware } from '../middlewares/auth.middleware';
import { validateCreateReview } from '../validators/review.validator';

const router = Router();

router.use(authMiddleware);
router.post('/', validateCreateReview, reviewController.createReview);

export default router;
