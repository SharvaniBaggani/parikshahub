import { startServiceRuntime } from '@parikshahub/shared';
import { prisma } from './database.js';

export function startExamRuntime() {
  return startServiceRuntime(prisma, 'exam-service');
}
