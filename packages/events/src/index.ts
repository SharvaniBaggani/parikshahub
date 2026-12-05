import { z } from 'zod';

/**
 * Shared event envelope used for communication
 * between ParikshaHub services and background workers.
 */
export const EventEnvelopeSchema = z.object({
  eventId: z.string().uuid(),
  eventType: z.string().min(1),
  eventVersion: z.number().int().positive(),
  occurredAt: z.string().datetime(),
  producer: z.string().min(1),
  correlationId: z.string().uuid(),
  causationId: z.string().uuid().optional(),
  payload: z.record(z.string(), z.unknown()),
});

export type EventEnvelope = z.infer<typeof EventEnvelopeSchema>;

/**
 * Validates an incoming event before processing.
 */
export function parseEvent(input: unknown): EventEnvelope {
  return EventEnvelopeSchema.parse(input);
}

export { EVENT_TYPES } from './event-types.js';
export type { EventType } from './event-types.js';

export {
  RABBITMQ_EXCHANGES,
  RABBITMQ_QUEUES,
  RABBITMQ_DEAD_LETTER_QUEUES,
  RABBITMQ_BINDINGS,
} from './rabbitmq-topology.js';

export {
  connectRabbitMQ,
  setupRabbitMQTopology,
  closeRabbitMQ,
} from './rabbitmq.js';

export {
  getRetryAttempt,
  publishRetry,
  publishToDeadLetterQueue,
  getRetryDelay,
} from './retry.js';
export {
  consumeWithRetry,
} from './consumer.js';

export type {
  MessageHandler,
  ConsumerOptions,
} from './consumer.js';
