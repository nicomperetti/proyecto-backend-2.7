import { Router } from 'express';
import { authMiddleware } from '../middlewares/auth.middleware.js';
import { authorize } from '../middlewares/authorize.middleware.js';
import * as controller from '../controllers/events.controller.js';
import * as ticketsController from '../controllers/tickets.controller.js';

const router = Router();

router.post('/:eid/tickets', authMiddleware, ticketsController.create);
router.get('/:eid/tickets', authMiddleware, authorize('organizer', 'admin'), ticketsController.byEvent);

router.get('/', controller.listEvents);
router.get('/:id', controller.getEvent);
router.post('/', authMiddleware, authorize('organizer', 'admin'), controller.createEvent);
router.put('/:id', authMiddleware, authorize('organizer', 'admin'), controller.updateEvent);
router.patch('/:id/status', authMiddleware, authorize('organizer', 'admin'), controller.updateEventStatus);

export default router;
