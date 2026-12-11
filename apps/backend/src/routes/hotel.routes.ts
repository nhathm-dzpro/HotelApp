import { Router } from 'express';
import * as hotelController from '../controllers/hotel.controller';

const router = Router();

router.get('/', hotelController.getHotels);
router.get('/:id', hotelController.getHotelDetail);

export default router;
