import 'dotenv/config';
import { startHttpService } from '@parikshahub/shared';
import { loadInfrastructureConfig } from '@parikshahub/shared';
import { createServiceHealthRouter } from './health.js';
import { prisma } from './database.js';

loadInfrastructureConfig();
await startHttpService({
  serviceName: 'application-service',
  port: Number(process.env.APPLICATION_PORT ?? 4101),
  createHealth: createServiceHealthRouter,
});
