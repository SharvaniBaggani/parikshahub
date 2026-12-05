import type {
  Channel,
  ConfirmChannel,
  ConsumeMessage,
  Replies,
} from 'amqplib';

import {
  getRetryAttempt,
  publishRetry,
  publishToDeadLetterQueue,
} from './retry.js';

export type MessageHandler = (
  message: ConsumeMessage,
) => Promise<void>;

export interface ConsumerOptions {
  queue: string;
  prefetch?: number;
}

/**
 * Consumes messages using a dedicated consumer channel.
 * Retry and dead-letter publishing use a separate confirm channel.
 *
 * Original messages are acknowledged only after:
 * 1. Successful processing, OR
 * 2. Successful broker-confirmed retry/DLQ publication.
 */
export async function consumeWithRetry(
  consumerChannel: Channel,
  publisherChannel: ConfirmChannel,
  options: ConsumerOptions,
  handler: MessageHandler,
): Promise<Replies.Consume> {
  const { queue, prefetch = 10 } = options;

  if (!queue.trim()) {
    throw new Error('Consumer queue name is required');
  }

  if (!Number.isInteger(prefetch) || prefetch < 1) {
    throw new Error('Consumer prefetch must be a positive integer');
  }

  await consumerChannel.prefetch(prefetch);

  return consumerChannel.consume(
    queue,
    async (message) => {
      if (!message) return;

      try {
        await handler(message);

        // Processing succeeded.
        consumerChannel.ack(message);
      } catch (processingError) {
        const attempt = getRetryAttempt(message);

        console.error(
          `[consumer:${queue}] Message processing failed`,
          {
            messageId: message.properties.messageId,
            attempt,
            error: processingError instanceof Error
              ? processingError.message
              : String(processingError),
          },
        );

        try {
          if (attempt >= 3) {
            await publishToDeadLetterQueue(
              publisherChannel,
              queue,
              message,
            );
          } else {
            const retryPublished = await publishRetry(
              publisherChannel,
              queue,
              message,
            );

            if (!retryPublished) {
              await publishToDeadLetterQueue(
                publisherChannel,
                queue,
                message,
              );
            }
          }

          // ACK only after retry/DLQ publication is confirmed.
          consumerChannel.ack(message);
        } catch (publishingError) {
          console.error(
            `[consumer:${queue}] Retry/DLQ publishing failed. ` +
            'Closing consumer channel so the message can be redelivered.',
            publishingError,
          );

          // The original delivery remains unacknowledged.
          // Closing this channel causes RabbitMQ to requeue it.
          try {
            await consumerChannel.close();
          } catch (closeError) {
            console.error(
              `[consumer:${queue}] Consumer channel close failed`,
              closeError,
            );
          }
        }
      }
    },
    { noAck: false },
  );
}
