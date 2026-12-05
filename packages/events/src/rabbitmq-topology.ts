export const RABBITMQ_EXCHANGES = {
  EVENTS: 'parikshahub.events',
  DEAD_LETTER: 'parikshahub.dead-letter',
} as const;

export const RABBITMQ_QUEUES = {
  APPLICATION: 'application.events',
  EXAM: 'exam.events',
  ASSESSMENT: 'assessment.events',

  ALLOCATION_WORKER: 'allocation.worker',
  ADMIT_CARD_WORKER: 'admit-card.worker',
  SCAN_WORKER: 'scan.worker',
  SCORING_WORKER: 'scoring.worker',
  NOTIFICATION_WORKER: 'notification.worker',
} as const;

export const RABBITMQ_DEAD_LETTER_QUEUES = {
  APPLICATION: 'application.events.dlq',
  EXAM: 'exam.events.dlq',
  ASSESSMENT: 'assessment.events.dlq',

  ALLOCATION_WORKER: 'allocation.worker.dlq',
  ADMIT_CARD_WORKER: 'admit-card.worker.dlq',
  SCAN_WORKER: 'scan.worker.dlq',
  SCORING_WORKER: 'scoring.worker.dlq',
  NOTIFICATION_WORKER: 'notification.worker.dlq',
} as const;

export const RABBITMQ_BINDINGS = [
  { queue: RABBITMQ_QUEUES.APPLICATION, routingKey: 'application.*' },
  { queue: RABBITMQ_QUEUES.APPLICATION, routingKey: 'payment.*' },

  { queue: RABBITMQ_QUEUES.EXAM, routingKey: 'seat.*' },
  { queue: RABBITMQ_QUEUES.EXAM, routingKey: 'admit_card.*' },
  { queue: RABBITMQ_QUEUES.EXAM, routingKey: 'payment.succeeded' },
  { queue: RABBITMQ_QUEUES.EXAM, routingKey: 'application.waived' },

  { queue: RABBITMQ_QUEUES.ASSESSMENT, routingKey: 'answer_sheet.*' },
  { queue: RABBITMQ_QUEUES.ASSESSMENT, routingKey: 'scoring.*' },
  { queue: RABBITMQ_QUEUES.ASSESSMENT, routingKey: 'objection.*' },
  { queue: RABBITMQ_QUEUES.ASSESSMENT, routingKey: 'results.*' },

  { queue: RABBITMQ_QUEUES.ALLOCATION_WORKER, routingKey: 'seat.allocation_requested' },
  { queue: RABBITMQ_QUEUES.ADMIT_CARD_WORKER, routingKey: 'admit_card.generation_requested' },
  { queue: RABBITMQ_QUEUES.SCAN_WORKER, routingKey: 'answer_sheet.uploaded' },
  { queue: RABBITMQ_QUEUES.SCORING_WORKER, routingKey: 'scoring.requested' },
  { queue: RABBITMQ_QUEUES.NOTIFICATION_WORKER, routingKey: 'notification.requested' },
] as const;

/**
 * Retry delays for transient message-processing failures.
 * Attempt 1: 5 seconds
 * Attempt 2: 30 seconds
 * Attempt 3: 2 minutes
 */
export const RABBITMQ_RETRY_DELAYS_MS = {
  1: 5_000,
  2: 30_000,
  3: 120_000,
} as const;

export type RetryAttempt = keyof typeof RABBITMQ_RETRY_DELAYS_MS;

/**
 * Generates a dedicated retry queue name for an original queue.
 */
export function getRetryQueueName(
  queue: string,
  attempt: RetryAttempt,
): string {
  return `${queue}.retry.${attempt}`;
}
