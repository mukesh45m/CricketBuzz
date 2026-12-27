import { Router } from 'express';
import * as authController from '../controllers/auth.controller.js';
import { optionalAuth, requireAuth } from '../middleware/auth.middleware.js';
import { authLimiter } from '../middleware/rateLimit.js';
import { validate } from '../middleware/validate.js';
import {
  changePasswordSchema,
  loginSchema,
  registerSchema,
  updateProfileSchema,
} from '../validators/auth.validator.js';

const router = Router();

router.post('/register', authLimiter, validate({ body: registerSchema }), authController.register);
router.post('/login', authLimiter, validate({ body: loginSchema }), authController.login);
router.post('/logout', optionalAuth, authController.logout);

router.get('/me', requireAuth, authController.getMe);
router.patch(
  '/profile',
  requireAuth,
  validate({ body: updateProfileSchema }),
  authController.updateProfile
);
router.patch(
  '/password',
  requireAuth,
  validate({ body: changePasswordSchema }),
  authController.changePassword
);

export default router;
