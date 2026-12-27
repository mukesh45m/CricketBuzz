import { Router } from 'express';
import * as teamController from '../controllers/team.controller.js';
import {
  requireApprovedConductor,
  requireAuth,
  requireOwnership,
} from '../middleware/auth.middleware.js';
import { uploadTeamLogoMiddleware } from '../middleware/upload.middleware.js';
import { validate } from '../middleware/validate.js';
import { Team } from '../models/Team.model.js';
import {
  addTeamPlayerSchema,
  createTeamSchema,
  listOwnTeamsQuerySchema,
  updateTeamPlayerSchema,
  updateTeamSchema,
} from '../validators/team.validator.js';

const router = Router();

router.use(requireAuth, requireApprovedConductor);

router.get('/', validate({ query: listOwnTeamsQuerySchema }), teamController.listOwnTeams);
router.post('/', validate({ body: createTeamSchema }), teamController.createTeam);

router.get('/:id', requireOwnership(Team), teamController.getOwnTeamDetail);
router.patch(
  '/:id',
  requireOwnership(Team),
  validate({ body: updateTeamSchema }),
  teamController.updateTeam
);
router.delete('/:id', requireOwnership(Team), teamController.deleteTeam);

router.post(
  '/:id/logo',
  requireOwnership(Team),
  uploadTeamLogoMiddleware,
  teamController.uploadTeamLogo
);

router.post(
  '/:id/players',
  requireOwnership(Team),
  validate({ body: addTeamPlayerSchema }),
  teamController.addPlayerToTeam
);
router.patch(
  '/:id/players/:playerId',
  requireOwnership(Team),
  validate({ body: updateTeamPlayerSchema }),
  teamController.updateTeamPlayer
);
router.delete(
  '/:id/players/:playerId',
  requireOwnership(Team),
  teamController.removePlayerFromTeam
);

export default router;
