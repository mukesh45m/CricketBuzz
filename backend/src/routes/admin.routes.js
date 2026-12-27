import { Router } from 'express';
import * as adminController from '../controllers/admin.controller.js';
import {
  requireAuth,
  requireRole,
} from '../middleware/auth.middleware.js';
import { ROLES } from '../utils/constants.js';
import { validate } from '../middleware/validate.js';
import {
  conductorIdSchema,
  pendingConductorsQuerySchema,
  rejectConductorSchema,
  adminUsersQuerySchema,
  updateUserStatusSchema,
} from '../validators/admin.validator.js';

const router = Router();

// Every admin endpoint requires Super Admin authentication.
router.use(
  requireAuth,
  requireRole(ROLES.SUPER_ADMIN)
);

router.get('/dashboard/stats', adminController.getDashboardStats);
router.get(
  '/conductors/pending',
  validate({ query: pendingConductorsQuerySchema }),
  adminController.listPendingConductors
);
router.get(
  '/conductors/:id',
  validate({ params: conductorIdSchema }),
  adminController.getConductorDetails
);
router.patch(
  '/conductors/:id/approve',
  validate({ params: conductorIdSchema }),
  adminController.approveConductor
);
router.patch(
  '/conductors/:id/reject',
  validate({ params: conductorIdSchema, body: rejectConductorSchema }),
  adminController.rejectConductor
);

router.get(
  '/users',
  validate({ query: adminUsersQuerySchema }),
  adminController.listAdminUsers
);

router.get(
  '/users/:id',
  validate({ params: conductorIdSchema }),
  adminController.getAdminUserDetails
);

router.patch(
  '/users/:id/status',
  validate({
    params: conductorIdSchema,
    body: updateUserStatusSchema,
  }),
  adminController.updateAdminUserStatus
);

export default router;
