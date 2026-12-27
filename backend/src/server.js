import http from 'node:http';
import { createApp } from './app.js';
import { env } from './config/env.js';
import { logger } from './config/logger.js';
import { connectDB, disconnectDB } from './config/db.js';
import { connectRedis, disconnectRedis } from './config/redis.js';

let server;
let shuttingDown = false;

async function startServer() {
  try {
    await connectDB();
  } catch (err) {
    logger.error({ err: err.message }, 'Failed to connect to MongoDB at startup');
    if (env.isProd) {
      process.exit(1);
    }
    logger.warn('Starting in degraded dev mode — /api/v1/health will report 503 until MongoDB is available.');
  }

  await connectRedis();

  const app = createApp();
  server = http.createServer(app);

  server.listen(env.PORT, () => {
    logger.info(
      {
        port: env.PORT,
        env: env.NODE_ENV,
        origins: env.allowedOrigins,
      },
      `CricketBuzz backend listening on http://localhost:${env.PORT}`
    );
  });
}

async function shutdown(signal) {
  if (shuttingDown) return;
  shuttingDown = true;
  logger.info({ signal }, 'Shutting down gracefully...');

  const forceExitTimer = setTimeout(() => {
    logger.error('Forced shutdown after timeout');
    process.exit(1);
  }, 10000);
  forceExitTimer.unref();

  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  await Promise.allSettled([disconnectRedis(), disconnectDB()]);
  logger.info('Shutdown complete');
  process.exit(0);
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('unhandledRejection', (reason) => {
  logger.error({ err: reason }, 'Unhandled promise rejection');
});
process.on('uncaughtException', (err) => {
  logger.fatal({ err }, 'Uncaught exception');
  shutdown('uncaughtException');
});

startServer();
