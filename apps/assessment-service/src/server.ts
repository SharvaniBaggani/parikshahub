import 'dotenv/config';
import { startHttpService } from '@parikshahub/shared';
import { loadInfrastructureConfig } from '@parikshahub/shared';
import { createServiceHealthRouter } from './health.js';

loadInfrastructureConfig();
await startHttpService({
  serviceName: 'assessment-service',
  port: Number(process.env.ASSESSMENT_PORT ?? 4103),
  createHealth: createServiceHealthRouter,
});
