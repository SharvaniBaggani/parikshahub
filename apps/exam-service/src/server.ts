import 'dotenv/config';
import { startHttpService } from '@parikshahub/shared';
import { loadInfrastructureConfig } from '@parikshahub/shared';
import { createServiceHealthRouter } from './health.js';

loadInfrastructureConfig();
await startHttpService({
  serviceName: 'exam-service',
  port: Number(process.env.EXAM_PORT ?? 4102),
  createHealth: createServiceHealthRouter,
});
