
import type { ConfirmChannel, ConsumeMessage } from 'amqplib';

import {
  RABBITMQ_DEAD_LETTER_QUEUES,
  RABBITMQ_RETRY_DELAYS_MS,
  getRetryQueueName,
  type RetryAttempt,
} from './rabbitmq-topology.js';

const ORIGINAL_TO_DLQ: Record<string, string> = {
  'application.events': RABBITMQ_DEAD_LETTER_QUEUES.APPLICATION,
  'exam.events': RABBITMQ_DEAD_LETTER_QUEUES.EXAM,
  'assessment.events': RABBITMQ_DEAD_LETTER_QUEUES.ASSESSMENT,
  'allocation.worker': RABBITMQ_DEAD_LETTER_QUEUES.ALLOCATION_WORKER,
  'admit-card.worker': RABBITMQ_DEAD_LETTER_QUEUES.ADMIT_CARD_WORKER,
  'scan.worker': RABBITMQ_DEAD_LETTER_QUEUES.SCAN_WORKER,
  'scoring.worker': RABBITMQ_DEAD_LETTER_QUEUES.SCORING_WORKER,
  'notification.worker': RABBITMQ_DEAD_LETTER_QUEUES.NOTIFICATION_WORKER,
};

const RETRY_HEADER = 'x-parikshahub-retry-attempt';

function assertKnownQueue(originalQueue: string): void {
  if (!Object.hasOwn(ORIGINAL_TO_DLQ, originalQueue)) {
    throw new Error(`Unknown original queue: ${originalQueue}`);
  }
}

function getPersistentMessageOptions(message: ConsumeMessage) {
  return {
    persistent: true,
    contentType: message.properties.contentType,
    contentEncoding: message.properties.contentEncoding,
    correlationId: message.properties.correlationId,
    messageId: message.properties.messageId,
    type: message.properties.type,
    headers: { ...message.properties.headers },
  };
}

/**
 * Publishes a message and waits for RabbitMQ's broker confirmation.
 */
async function publishAndConfirm(
  channel: ConfirmChannel,
  queue: string,
  message: ConsumeMessage,
  headers: Record<string, unknown>,
): Promise<void> {
  channel.sendToQueue(queue, message.content, {
    ...getPersistentMessageOptions(message),
    headers,
  });

  await channel.waitForConfirms();
}

/**
 * Reads the current retry attempt from message headers.
 */
export function getRetryAttempt(message: ConsumeMessage): number {
  const value = message.properties.headers?.[RETRY_HEADER];

  if (typeof value !== 'number' || !Number.isInteger(value) || value < 0) {
    return 0;
  }

  return value;
}

/**
 * Publishes a failed message to its next retry queue.
 *
 * Returns false when all three retry attempts are exhausted.
 * The consumer must ACK the original message only after
 * successful publication and broker confirmation.
 */
export async function publishRetry(
  channel: ConfirmChannel,
  originalQueue: string,
  message: ConsumeMessage,
): Promise<boolean> {
  assertKnownQueue(originalQueue);

  const currentAttempt = getRetryAttempt(message);

  if (currentAttempt >= 3) {
    return false;
  }

  const nextAttempt = (currentAttempt + 1) as RetryAttempt;
  const retryQueue = getRetryQueueName(originalQueue, nextAttempt);

  const headers = {
    ...message.properties.headers,
    [RETRY_HEADER]: nextAttempt,
  };

  await publishAndConfirm(channel, retryQueue, message, headers);

  return true;
}

/**
 * Publishes an exhausted message to its dead-letter queue.
 */
export async function publishToDeadLetterQueue(
  channel: ConfirmChannel,
  originalQueue: string,
  message: ConsumeMessage,
): Promise<void> {
  assertKnownQueue(originalQueue);

  const deadLetterQueue = ORIGINAL_TO_DLQ[originalQueue];

  await publishAndConfirm(channel, deadLetterQueue, message, {
    ...message.properties.headers,
    'x-parikshahub-final-failure': true,
  });
}

/**
 * Returns the configured delay for a retry attempt.
 */
export function getRetryDelay(attempt: RetryAttempt): number {
  return RABBITMQ_RETRY_DELAYS_MS[attempt];
}
