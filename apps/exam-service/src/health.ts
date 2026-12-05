import { createHealthRouter, startEventConsumer } from '@parikshahub/shared';
import { startExamRuntime } from './runtime.js';
import { createExamRouter, handleExamEvent } from './business.js';
import { prisma } from './database.js';

export async function createServiceHealthRouter() {
  const runtime = await startExamRuntime();
  const consumer = await startEventConsumer({
    serviceName: 'exam-service',
    queue: 'exam.events',
    database: prisma as any,
    handler: (event, transaction) => handleExamEvent(event, transaction as any),
  });

  return {
    router: createExamRouter().use(createHealthRouter(
      'exam-service',
      () => runtime.checkReadiness(),
    )),
    shutdown: async () => { await consumer.shutdown(); await runtime.shutdown(); },
  };
}
