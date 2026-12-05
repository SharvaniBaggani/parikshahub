import { createHealthRouter } from '@parikshahub/shared';
import { startApplicationRuntime } from './runtime.js';
import { createApplicationRouter } from './business.js';

export async function createServiceHealthRouter() {
  const runtime = await startApplicationRuntime();

  return {
    router: createApplicationRouter().use(createHealthRouter(
      'application-service',
      () => runtime.checkReadiness(),
    )),
    shutdown: () => runtime.shutdown(),
  };
}
