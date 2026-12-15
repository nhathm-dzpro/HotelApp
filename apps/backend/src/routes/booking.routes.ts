import { Router } from 'express';
import * as bookingController from '../controllers/booking.controller';
import { authMiddleware } from '../middlewares/auth.middleware';
import { validateCreateBooking } from '../validators/booking.validator';

const router = Router();

router.use(authMiddleware);
router.get('/me', bookingController.getMyBookings);
router.get('/', bookingController.getMyBookings);
router.get('/:id/payment-status', bookingController.getMyBookingPaymentStatus);
router.post('/', validateCreateBooking, bookingController.createBooking);
router.patch('/:id/cancel', bookingController.cancelMyBooking);

export default router;
