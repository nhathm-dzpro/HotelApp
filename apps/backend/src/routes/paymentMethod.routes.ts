import { Router } from 'express';
import * as paymentMethodController from '../controllers/paymentMethod.controller';
import { authMiddleware } from '../middlewares/auth.middleware';
import {
  validateInitiateLink,
  validateVerifyLink,
} from '../validators/paymentMethod.validator';

const router = Router();

router.use(authMiddleware);
router.get('/', paymentMethodController.getPaymentMethods);
router.post('/initiate-link', validateInitiateLink, paymentMethodController.initiateLink);
router.post('/verify-link', validateVerifyLink, paymentMethodController.verifyLink);
router.patch('/:id/default', paymentMethodController.setDefault);
router.delete('/:id', paymentMethodController.removePaymentMethod);

export default router;
