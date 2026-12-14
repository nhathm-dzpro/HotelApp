import { Router } from 'express';
import * as roomController from '../controllers/room.controller';

const router = Router();

router.get('/:roomId/booked-slots', roomController.getRoomBookedSlots);

export default router;
