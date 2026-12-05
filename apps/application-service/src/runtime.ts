import { startServiceRuntime } from '@parikshahub/shared';
import { prisma } from './database.js';

export function startApplicationRuntime() {
  return startServiceRuntime(prisma, 'application-service');
}
