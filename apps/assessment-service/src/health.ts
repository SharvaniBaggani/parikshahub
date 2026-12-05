import { createHealthRouter, startEventConsumer } from '@parikshahub/shared';
import { startAssessmentRuntime } from './runtime.js';
import { createAssessmentRouter, processAssessmentEvent } from './business.js';
import { prisma } from './database.js';

export async function createServiceHealthRouter() {
  const runtime = await startAssessmentRuntime();
  const consumer = await startEventConsumer({ serviceName: 'assessment-service', queue: 'assessment.events', database: prisma as any, handler: (event, transaction) => processAssessmentEvent(event, transaction as any) });

  return {
    router: createAssessmentRouter().use(createHealthRouter(
      'assessment-service',
      () => runtime.checkReadiness(),
    )),
    shutdown: async () => { await consumer.shutdown(); await runtime.shutdown(); },
  };
}
