import { Router } from 'express';
import * as adminController from '../controllers/admin.controller';
import { authMiddleware } from '../middlewares/auth.middleware';
import { requireAdmin } from '../middlewares/admin.middleware';
import {
  validateAdminHotel,
  validateAdminRoom,
  validateAdminUpdateBookingStatus,
  validateAdminUpdateUser,
} from '../validators/admin.validator';

const router = Router();

router.use(authMiddleware, requireAdmin);

// Dashboard
router.get('/dashboard', adminController.getDashboard);

// Bookings
router.get('/bookings', adminController.getBookings);
router.patch(
  '/bookings/:id/status',
  validateAdminUpdateBookingStatus,
  adminController.updateBookingStatus,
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
router.patch('/users/:id', validateAdminUpdateUser, adminController.updateUser);

// Reviews
router.get('/reviews', adminController.getReviews);
router.delete('/reviews/:id', adminController.deleteReview);

export default router;
