import { Router } from 'express';
import healthRoutes from './health.routes.js';
import authRoutes from './auth.routes.js';
import publicRoutes from './public.routes.js';
import conductorRoutes from './conductor.routes.js';
import teamRoutes from './team.routes.js';
import matchRoutes from './match.routes.js';
import adminRoutes from './admin.routes.js';

const router = Router();

router.use('/health', healthRoutes);
router.use('/auth', authRoutes);
router.use('/public', publicRoutes);
router.use('/conductor', conductorRoutes);
router.use('/teams', teamRoutes);
router.use('/matches', matchRoutes);
router.use('/admin', adminRoutes);

export default router;
