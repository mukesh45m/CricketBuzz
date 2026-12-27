import { Router } from 'express';
import * as scoringController from '../controllers/scoring.controller.js';
import { validate } from '../middleware/validate.js';
import {
  addCommentarySchema,
  recordDeliverySchema,
  startSecondInningsSchema,
  updateActivePlayersSchema,
} from '../validators/scoring.validator.js';

const router = Router({ mergeParams: true });

router.get('/state', scoringController.getScoringState);
router.patch(
  '/players',
  validate({ body: updateActivePlayersSchema }),
  scoringController.updateActivePlayers
);
router.post(
  '/delivery',
  validate({ body: recordDeliverySchema }),
  scoringController.recordDelivery
);
router.post('/undo', scoringController.undoLastDelivery);
router.post(
  '/start-second-innings',
  validate({ body: startSecondInningsSchema }),
  scoringController.startSecondInnings
);
router.post(
  '/commentary',
  validate({ body: addCommentarySchema }),
  scoringController.addManualCommentary
);

export default router;
