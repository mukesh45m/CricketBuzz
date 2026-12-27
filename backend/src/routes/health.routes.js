import { Router } from 'express';
import { getDbStatus } from '../config/db.js';
import { getRedisStatus } from '../config/redis.js';
import { env } from '../config/env.js';
import { sendResponse } from '../utils/apiResponse.js';

const router = Router();

router.get('/', (_req, res) => {
  const database = getDbStatus();
  const redis = getRedisStatus();
  const isHealthy = database.status === 'connected';

  sendResponse(res, {
    statusCode: isHealthy ? 200 : 503,
    message: isHealthy ? 'CricketBuzz API is healthy' : 'CricketBuzz API is degraded',
    data: {
      service: 'cricketbuzz-backend',
      environment: env.NODE_ENV,
      uptimeSeconds: Math.floor(process.uptime()),
      timestamp: new Date().toISOString(),
      dependencies: {
        mongodb: database,
        redis,
      },
    },
  });
});

export default router;
