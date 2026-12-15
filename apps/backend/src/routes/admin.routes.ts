import { Router } from 'express';
import * as adminController from '../controllers/admin.controller';
import { authMiddleware } from '../middlewares/auth.middleware';
import { requireAdmin } from '../middlewares/admin.middleware';
import {
  validateAdminCreateUser,
  validateAdminHotel,
  validateAdminPaymentConfig,
  validateAdminRoom,
  validateAdminUpdateBookingStatus,
  validateAdminUpdateUser,
} from '../validators/admin.validator';

const router = Router();

router.use(authMiddleware, requireAdmin);

// Dashboard
router.get('/dashboard', adminController.getDashboard);

// Bookings
router.get('/bookings/pending-payments', adminController.getPendingPayments);
router.get('/bookings', adminController.getBookings);
router.patch('/bookings/:id/approve', adminController.approveBooking);
router.patch(
  '/bookings/:id/confirm-payment',
  adminController.confirmBookingPayment,
);
router.patch(
  '/bookings/:id/status',
  validateAdminUpdateBookingStatus,
  adminController.updateBookingStatus,
);

// Payment Config (VietQR)
router.get('/payment-config', adminController.getPaymentConfig);
router.put(
  '/payment-config',
  validateAdminPaymentConfig,
  adminController.upsertPaymentConfig,
);

// Hotels & Rooms
router.get('/hotels', adminController.getHotels);
router.post('/hotels', validateAdminHotel, adminController.createHotel);
router.put('/hotels/:id', validateAdminHotel, adminController.updateHotel);
router.delete('/hotels/:id', adminController.deleteHotel);
router.post('/hotels/:hotelId/rooms', validateAdminRoom, adminController.createRoom);
router.put('/rooms/:roomId', validateAdminRoom, adminController.updateRoom);
router.delete('/rooms/:roomId', adminController.deleteRoom);

// Users
router.get('/users', adminController.getUsers);
router.post('/users', validateAdminCreateUser, adminController.createUser);
router.patch('/users/:id', validateAdminUpdateUser, adminController.updateUser);
router.delete('/users/:id', adminController.deleteUser);

// Reviews
router.get('/reviews', adminController.getReviews);
router.delete('/reviews/:id', adminController.deleteReview);

export default router;
