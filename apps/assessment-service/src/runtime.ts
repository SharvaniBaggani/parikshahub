import { startServiceRuntime } from '@parikshahub/shared';
import { prisma } from './database.js';

export function startAssessmentRuntime() {
  return startServiceRuntime(prisma, 'assessment-service');
}
