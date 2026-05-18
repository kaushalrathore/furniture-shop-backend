import { createClient } from 'redis';

import { env } from '@/config/env';
import { logger } from '@/shared/logging/logger';

const globalForRedis = globalThis as unknown as {
  redisClient?: ReturnType<typeof createClient>;
};

export const redisClient =
  globalForRedis.redisClient ??
  createClient({
    url: env.REDIS_URL,
  });

redisClient.on('error', (error) => {
  logger.error({ error }, 'Redis connection error');
});

if (env.NODE_ENV !== 'production') {
  globalForRedis.redisClient = redisClient;
}

export async function connectRedis() {
  if (!redisClient.isOpen) {
    await redisClient.connect();
  }
}
