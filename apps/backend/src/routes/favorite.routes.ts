import { Router } from 'express';
import * as favoriteController from '../controllers/favorite.controller';
import { authMiddleware } from '../middlewares/auth.middleware';

const router = Router();

router.use(authMiddleware);
router.get('/', favoriteController.getMyFavorites);
router.post('/:hotelId/toggle', favoriteController.toggleFavorite);

export default router;
