import { Router } from 'express';
import * as conductorController from '../controllers/conductor.controller.js';
import { requireAuth, requireRole } from '../middleware/auth.middleware.js';
import { ROLES } from '../utils/constants.js';

const router = Router();

router.use(requireAuth, requireRole(ROLES.CONDUCTOR, ROLES.SUPER_ADMIN));

router.get('/overview', conductorController.getConductorOverview);
router.get('/notifications', conductorController.listNotifications);
router.patch('/notifications/read-all', conductorController.markAllNotificationsRead);
router.patch('/notifications/:id/read', conductorController.markNotificationRead);

export default router;
