import { Router } from 'express';
import { authMiddleware } from '../middlewares/auth.middleware.js';
import * as controller from '../controllers/tickets.controller.js';

const router = Router();
router.get('/my-tickets', authMiddleware, controller.mine);
router.patch('/:tid/cancel', authMiddleware, controller.cancel);
export default router;
