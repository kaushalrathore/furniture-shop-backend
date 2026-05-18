import { createApp } from '@/app/app';
import { env } from '@/config/env';
import { prisma } from '@/database/prisma';
import { connectRedis } from '@/database/redis';
import { logger } from '@/shared/logging/logger';

async function bootstrap() {
  const app = createApp();

  await prisma.$connect();
  await connectRedis();

  app.listen(env.PORT, () => {
    logger.info({ port: env.PORT }, 'HTTP server started');
  });
}

void bootstrap().catch((error) => {
  logger.fatal({ error }, 'Failed to bootstrap application');
  process.exit(1);
});
