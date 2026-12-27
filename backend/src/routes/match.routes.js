import { Router } from 'express';
import * as matchController from '../controllers/match.controller.js';
import {
  requireApprovedConductor,
  requireAuth,
  requireOwnership,
} from '../middleware/auth.middleware.js';
import { validate } from '../middleware/validate.js';
import { Match } from '../models/Match.model.js';
import scoringRoutes from './scoring.routes.js';
import {
  completeMatchSchema,
  conductTossSchema,
  createMatchSchema,
  listOwnMatchesQuerySchema,
  pauseMatchSchema,
  setPlayingXISchema,
  startMatchSchema,
  updateMatchSchema,
} from '../validators/match.validator.js';

const router = Router();

router.use(requireAuth, requireApprovedConductor);

router.get('/', validate({ query: listOwnMatchesQuerySchema }), matchController.listOwnMatches);
router.post('/', validate({ body: createMatchSchema }), matchController.createMatch);

router.get('/:id', requireOwnership(Match), matchController.getOwnMatchDetail);
router.patch(
  '/:id',
  requireOwnership(Match),
  validate({ body: updateMatchSchema }),
  matchController.updateMatch
);

router.put(
  '/:id/playing-xi',
  requireOwnership(Match),
  validate({ body: setPlayingXISchema }),
  matchController.setPlayingXI
);
router.post(
  '/:id/toss',
  requireOwnership(Match),
  validate({ body: conductTossSchema }),
  matchController.conductToss
);
router.post(
  '/:id/start',
  requireOwnership(Match),
  validate({ body: startMatchSchema }),
  matchController.startMatch
);
router.post(
  '/:id/pause',
  requireOwnership(Match),
  validate({ body: pauseMatchSchema }),
  matchController.pauseMatch
);
router.post('/:id/resume', requireOwnership(Match), matchController.resumeMatch);
router.post(
  '/:id/complete',
  requireOwnership(Match),
  validate({ body: completeMatchSchema }),
  matchController.completeMatch
);
router.post('/:id/cancel', requireOwnership(Match), matchController.cancelMatch);

router.use('/:id/scoring', requireOwnership(Match), scoringRoutes);

export default router;
