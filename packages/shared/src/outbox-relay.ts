import type { ConfirmChannel } from 'amqplib';

import {
  publishOutboxBatch,
  type OutboxRelayOptions,
} from './reliability.js';

type OutboxDatabase = Parameters<typeof publishOutboxBatch>[0];

export interface OutboxRunnerOptions extends OutboxRelayOptions {
  pollIntervalMs?: number;
}

function wait(
  milliseconds: number,
  signal: AbortSignal,
): Promise<void> {
  return new Promise((resolve) => {
    if (signal.aborted) {
      resolve();
      return;
    }

    const timer = setTimeout(() => {
      signal.removeEventListener('abort', onAbort);
      resolve();
    }, milliseconds);

    const onAbort = () => {
      clearTimeout(timer);
      resolve();
    };

    signal.addEventListener('abort', onAbort, { once: true });
  });
}

export async function startOutboxRelay(
  database: OutboxDatabase,
  publisherChannel: ConfirmChannel,
  options: OutboxRunnerOptions,
  signal: AbortSignal,
): Promise<void> {
  const pollIntervalMs = options.pollIntervalMs ?? 1000;

  if (!Number.isInteger(pollIntervalMs) || pollIntervalMs < 100) {
    throw new Error('Outbox poll interval must be at least 100ms');
  }

  console.info(
    `[outbox:${options.workerId}] Relay started`,
  );

  while (!signal.aborted) {
    try {
      const published = await publishOutboxBatch(
        database,
        publisherChannel,
        options,
      );

      if (published > 0) {
        console.info(
          `[outbox:${options.workerId}] Published ${published} event(s)`,
        );
      }

      if (published === 0) {
        await wait(pollIntervalMs, signal);
      }
    } catch (error) {
      console.error(
        `[outbox:${options.workerId}] Relay iteration failed`,
        error,
      );

      await wait(Math.max(pollIntervalMs, 2000), signal);
    }
  }

  console.info(
    `[outbox:${options.workerId}] Relay stopped`,
  );
}
