import { randomUUID } from 'node:crypto';
import type { ConfirmChannel } from 'amqplib';
import type { EventEnvelope } from '@parikshahub/events';

export type PrismaTransaction = {
  outboxEvent: {
    create(args: {
      data: Record<string, unknown>;
    }): Promise<unknown>;
  };
  inboxEvent: {
    createMany(args: {
      data: Record<string, unknown>[];
      skipDuplicates?: boolean;
    }): Promise<{ count: number }>;
  };
};

type PrismaDatabase<TTransaction extends PrismaTransaction> = {
  $transaction<T>(
    callback: (transaction: TTransaction) => Promise<T>,
  ): Promise<T>;
};

export interface NewOutboxEvent {
  eventType: string;
  eventVersion?: number;
  producer: string;
  aggregateType: string;
  aggregateId: string;
  correlationId?: string;
  causationId?: string;
  payload: Record<string, unknown>;
}

export async function appendOutboxEvent(
  transaction: PrismaTransaction,
  input: NewOutboxEvent,
): Promise<EventEnvelope> {
  const event: EventEnvelope = {
    eventId: randomUUID(),
    eventType: input.eventType,
    eventVersion: input.eventVersion ?? 1,
    occurredAt: new Date().toISOString(),
    producer: input.producer,
    correlationId: input.correlationId ?? randomUUID(),
    ...(input.causationId ? { causationId: input.causationId } : {}),
    payload: input.payload,
  };

  await transaction.outboxEvent.create({
    data: {
      eventId: event.eventId,
      eventType: event.eventType,
      eventVersion: event.eventVersion,
      aggregateType: input.aggregateType,
      aggregateId: input.aggregateId,
      payload: event,
      occurredAt: new Date(event.occurredAt),
    },
  });

  return event;
}

export async function processInboxEvent<
  TTransaction extends PrismaTransaction,
  TResult,
>(
  database: PrismaDatabase<TTransaction>,
  consumerName: string,
  event: EventEnvelope,
  handler: (transaction: TTransaction) => Promise<TResult>,
): Promise<{ duplicate: boolean; result?: TResult }> {
  return database.$transaction(async (transaction) => {
    const inserted = await transaction.inboxEvent.createMany({
      data: [{
        consumerName,
        eventId: event.eventId,
        eventType: event.eventType,
      }],
      skipDuplicates: true,
    });

    if (inserted.count === 0) {
      return { duplicate: true };
    }

    const result = await handler(transaction);
    return { duplicate: false, result };
  });
}

interface OutboxRow {
  id: string;
  eventId: string;
  eventType: string;
  payload: EventEnvelope;
  attempts: number;
}

interface RawDatabase {
  $queryRawUnsafe<T>(
    query: string,
    ...values: unknown[]
  ): Promise<T>;

  $executeRawUnsafe(
    query: string,
    ...values: unknown[]
  ): Promise<number>;
}

export interface OutboxRelayOptions {
  workerId: string;
  batchSize?: number;
  leaseSeconds?: number;
  baseRetryMs?: number;
  maxRetryMs?: number;
  maxAttempts?: number;
}

function publishConfirmed(
  channel: ConfirmChannel,
  exchange: string,
  routingKey: string,
  payload: Buffer,
): Promise<void> {
  return new Promise((resolve, reject) => {
    channel.publish(
      exchange,
      routingKey,
      payload,
      {
        persistent: true,
        contentType: 'application/json',
        messageId: JSON.parse(payload.toString()).eventId,
        timestamp: Date.now(),
      },
      (error) => {
        if (error) reject(error);
        else resolve();
      },
    );
  });
}

export async function publishOutboxBatch(
  database: RawDatabase,
  channel: ConfirmChannel,
  options: OutboxRelayOptions,
): Promise<number> {
  const batchSize = options.batchSize ?? 50;
  const leaseSeconds = options.leaseSeconds ?? 60;
  const maxAttempts = options.maxAttempts ?? 10;
  const baseRetryMs = options.baseRetryMs ?? 1000;
  const maxRetryMs = options.maxRetryMs ?? 300000;

  if (!Number.isInteger(batchSize) || batchSize < 1) {
    throw new Error('Outbox batch size must be positive');
  }

  if (!Number.isInteger(maxAttempts) || maxAttempts < 1) {
    throw new Error('Maximum attempts must be positive');
  }

  if (!options.workerId.trim()) {
    throw new Error('Outbox worker ID is required');
  }

  const rows = await database.$queryRawUnsafe<OutboxRow[]>(
    `WITH candidates AS (
       SELECT id
       FROM outbox_events
       WHERE "publishedAt" IS NULL
         AND ("nextAttemptAt" IS NULL OR "nextAttemptAt" <= NOW())
         AND (
           "lockedAt" IS NULL
           OR "lockedAt" < NOW() - ($3 * INTERVAL '1 second')
         )
         AND attempts < $4
       ORDER BY "createdAt"
       FOR UPDATE SKIP LOCKED
       LIMIT $2
     )
     UPDATE outbox_events AS event
     SET "lockedAt" = NOW(),
         "lockedBy" = $1,
         attempts = event.attempts + 1
     FROM candidates
     WHERE event.id = candidates.id
     RETURNING event.id, event."eventId", event."eventType",
               event.payload, event.attempts`,
    options.workerId,
    batchSize,
    leaseSeconds,
    maxAttempts,
  );

  let published = 0;

  for (const row of rows) {
    try {
      await publishConfirmed(
        channel,
        'parikshahub.events',
        row.eventType,
        Buffer.from(JSON.stringify(row.payload)),
      );

      await database.$executeRawUnsafe(
        `UPDATE outbox_events
         SET "publishedAt" = NOW(),
             "lockedAt" = NULL,
             "lockedBy" = NULL,
             "lastError" = NULL
         WHERE id = $1 AND "lockedBy" = $2`,
        row.id,
        options.workerId,
      );

      published += 1;
    } catch (error) {
      const delayMs = Math.min(
        maxRetryMs,
        baseRetryMs * 2 ** Math.max(0, row.attempts - 1),
      );

      const message = error instanceof Error
        ? error.message.slice(0, 4000)
        : 'Unknown publishing error';

      await database.$executeRawUnsafe(
        `UPDATE outbox_events
         SET "lockedAt" = NULL,
             "lockedBy" = NULL,
             "nextAttemptAt" = CASE
               WHEN attempts >= $3 THEN NULL
               ELSE NOW() + ($4 * INTERVAL '1 millisecond')
             END,
             "lastError" = $5
         WHERE id = $1 AND "lockedBy" = $2`,
        row.id,
        options.workerId,
        maxAttempts,
        delayMs,
        message,
      );

      console.error(
        `[outbox] Failed to publish ${row.eventId} (attempt ${row.attempts}):`,
        message,
      );
    }
  }

  return published;
}
