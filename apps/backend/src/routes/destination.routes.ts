import { Router } from 'express';
import * as destinationController from '../controllers/destination.controller';

const router = Router();

router.get('/', destinationController.getDestinations);

export default router;
