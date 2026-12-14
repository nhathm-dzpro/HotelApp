import { Router } from 'express';
import { prisma } from '../config/prisma';
import { sendError, sendSuccess } from '../utils/apiResponse';
import authRoutes from './auth.routes';
import hotelRoutes from './hotel.routes';
import roomRoutes from './room.routes';
import bookingRoutes from './booking.routes';
import userRoutes from './user.routes';
import destinationRoutes from './destination.routes';
import reviewRoutes from './review.routes';
import favoriteRoutes from './favorite.routes';
import notificationRoutes from './notification.routes';
import paymentRoutes from './payment.routes';
import paymentMethodRoutes from './paymentMethod.routes';
import adminRoutes from './admin.routes';

const router = Router();

router.get('/health', async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    sendSuccess(
      res,
      {
        status: 'ok',
        database: 'connected',
        timestamp: new Date().toISOString(),
      },
      'Hotel Booking API is running',
    );
  } catch {
    sendError(res, 'Database connection failed', 503);
  }
});

router.use('/auth', authRoutes);
router.use('/hotels', hotelRoutes);
router.use('/rooms', roomRoutes);
router.use('/destinations', destinationRoutes);
router.use('/bookings', bookingRoutes);
router.use('/reviews', reviewRoutes);
router.use('/favorites', favoriteRoutes);
router.use('/notifications', notificationRoutes);
router.use('/payments', paymentRoutes);
router.use('/payment-methods', paymentMethodRoutes);
router.use('/admin', adminRoutes);
router.use('/users', userRoutes);

export default router;
