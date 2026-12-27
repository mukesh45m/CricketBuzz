import { getRedisClient, isRedisReady } from '../config/redis.js';
import { logger } from '../config/logger.js';

export async function cacheGet(key) {
  if (!isRedisReady()) return null;
  try {
    const raw = await getRedisClient().get(key);
    return raw ? JSON.parse(raw) : null;
  } catch (err) {
    logger.debug({ err: err.message, key }, 'Redis cache get failed');
    return null;
  }
}

export async function cacheSet(key, value, ttlSeconds = 30) {
  if (!isRedisReady()) return false;
  try {
    await getRedisClient().set(key, JSON.stringify(value), 'EX', ttlSeconds);
    return true;
  } catch (err) {
    logger.debug({ err: err.message, key }, 'Redis cache set failed');
    return false;
  }
}

export async function cacheDel(key) {
  if (!isRedisReady()) return false;
  try {
    await getRedisClient().del(key);
    return true;
  } catch (err) {
    logger.debug({ err: err.message, key }, 'Redis cache delete failed');
    return false;
  }
}

export async function cacheInvalidatePrefix(prefix) {
  if (!isRedisReady()) return 0;
  try {
    const client = getRedisClient();
    let cursor = '0';
    let deleted = 0;

    do {
      const [nextCursor, keys] = await client.scan(cursor, 'MATCH', `${prefix}*`, 'COUNT', 100);
      cursor = nextCursor;
      if (keys.length > 0) {
        deleted += await client.del(...keys);
      }
    } while (cursor !== '0');

    return deleted;
  } catch (err) {
    logger.debug({ err: err.message, prefix }, 'Redis cache prefix invalidation failed');
    return 0;
  }
}

export async function getOrSetCache(key, ttlSeconds, fetcher) {
  const cached = await cacheGet(key);
  if (cached !== null) {
    return { value: cached, cacheHit: true };
  }
  const value = await fetcher();
  await cacheSet(key, value, ttlSeconds);
  return { value, cacheHit: false };
}
