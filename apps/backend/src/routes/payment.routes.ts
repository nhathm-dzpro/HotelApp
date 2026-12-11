import { Router } from 'express';
import * as paymentController from '../controllers/payment.controller';
import { authMiddleware } from '../middlewares/auth.middleware';
import {
  validateConfirmPayment,
  validateCreatePaymentUrl,
} from '../validators/payment.validator';

const router = Router();

// VNPay callback does not carry user JWT header
router.get('/vnpay-return', paymentController.vnpayReturn);

// Authenticated client payment endpoints
router.post('/create-url', authMiddleware, validateCreatePaymentUrl, paymentController.createPaymentUrl);
router.post('/confirm', authMiddleware, validateConfirmPayment, paymentController.confirmPayment);

export default router;
