import { Router } from 'express';
import * as publicController from '../controllers/public.controller.js';
import { validate } from '../middleware/validate.js';
import { listMatchesQuerySchema, listTeamsQuerySchema } from '../validators/public.validator.js';

const router = Router();

router.get('/home', publicController.getHomeOverview);
router.get(
  '/matches',
  validate({ query: listMatchesQuerySchema }),
  publicController.listMatches
);
router.get('/matches/:id', publicController.getPublicMatchById);
router.get(
  '/teams',
  validate({ query: listTeamsQuerySchema }),
  publicController.listTeams
);
router.get('/teams/:id', publicController.getPublicTeamById);
router.get('/players/:id', publicController.getPublicPlayerById);
router.get('/series', publicController.listSeries);

export default router;
