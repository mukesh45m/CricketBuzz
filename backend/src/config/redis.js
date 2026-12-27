import Redis from 'ioredis';
import { env } from './env.js';
import { logger } from './logger.js';

let redisClient = null;
let redisReady = false;

export function getRedisClient() {
  return redisClient;
}

export function isRedisReady() {
  return Boolean(redisClient && redisReady && redisClient.status === 'ready');
}

export function getRedisStatus() {
  if (!env.REDIS_ENABLED) {
    return { enabled: false, status: 'disabled' };
  }
  if (!redisClient) {
    return { enabled: true, status: 'disconnected' };
  }
  return { enabled: true, status: redisClient.status };
}

export async function connectRedis() {
  if (!env.REDIS_ENABLED || env.isTest) {
    logger.info('Redis connection skipped');
    return null;
  }

  if (redisClient) {
    return redisClient;
  }

  const client = new Redis(env.REDIS_URL, {
    lazyConnect: true,
    maxRetriesPerRequest: 2,
    enableOfflineQueue: false,
    retryStrategy(times) {
      if (times > 5) {
        return null; // Stop retry storm; fail open and allow API to keep serving
      }
      return Math.min(times * 500, 3000);
    },
  });

  client.on('ready', () => {
    redisReady = true;
    logger.info('Redis ready');
  });

  client.on('end', () => {
    redisReady = false;
    logger.warn('Redis connection closed');
  });

  client.on('error', (err) => {
    redisReady = false;
    logger.warn({ err: err.message }, 'Redis error (failing open)');
  });

  redisClient = client;

  try {
    await client.connect();
    await client.ping();
  } catch (err) {
    redisReady = false;
    logger.warn({ err: err.message }, 'Redis unavailable at startup — continuing without cache');
  }

  return redisClient;
}

export async function disconnectRedis() {
  if (redisClient) {
    try {
      await redisClient.quit();
    } catch {
      redisClient.disconnect();
    } finally {
      redisClient = null;
      redisReady = false;
    }
  }
}
