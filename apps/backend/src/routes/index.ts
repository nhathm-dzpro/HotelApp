import { Router } from 'express';
import authRoutes from './auth.routes';
import hotelRoutes from './hotel.routes';
import bookingRoutes from './booking.routes';
import userRoutes from './user.routes';

const router = Router();

router.get('/health', (_req, res) => {
  res.json({ success: true, message: 'Hotel Booking API is running' });
});

router.use('/auth', authRoutes);
router.use('/hotels', hotelRoutes);
router.use('/bookings', bookingRoutes);
router.use('/users', userRoutes);

export default router;
