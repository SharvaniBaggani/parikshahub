import type {
  Channel,
  ConfirmChannel,
  ConsumeMessage,
} from 'amqplib';

import {
  closeRabbitMQ,
  connectRabbitMQ,
  setupRabbitMQTopology,
  parseEvent,
  publishRetry,
  publishToDeadLetterQueue,
} from '@parikshahub/events';

import type { EventEnvelope } from '@parikshahub/events';
import { processInboxEvent, type PrismaTransaction } from './reliability.js';

type InboxDatabase = Parameters<typeof processInboxEvent>[0];

export interface EventConsumerOptions {
  serviceName: string;
  queue: string;
  rabbitmqUrl?: string;
  prefetch?: number;
  database: InboxDatabase;
  handler: (event: EventEnvelope, transaction: PrismaTransaction) => Promise<void>;
}

export interface EventConsumerRuntime {
  shutdown(): Promise<void>;
}

export async function startEventConsumer(
  options: EventConsumerOptions,
): Promise<EventConsumerRuntime> {
  const rabbitmqUrl =
    options.rabbitmqUrl ?? process.env.RABBITMQ_URL;

  if (!rabbitmqUrl) {
    throw new Error('RABBITMQ_URL is not configured');
  }

  const { connection, channel: publisherChannel } =
    await connectRabbitMQ(rabbitmqUrl);

  let consumerChannel: Channel | undefined;
  let consumerTag: string | undefined;
  let shutdownPromise: Promise<void> | undefined;
  let active = true;

  try {
    await setupRabbitMQTopology(publisherChannel);

    consumerChannel = await connection.createChannel();

    await consumerChannel.prefetch(options.prefetch ?? 10);

    const consumeResult = await consumerChannel.consume(
      options.queue,
      (message) => {
        if (!message || !active) return;

        void processMessage(message).catch(async (error) => {
          console.error(
            `[consumer:${options.serviceName}] Processing failure`,
            error,
          );

          active = false;

          await consumerChannel?.close().catch((closeError) => {
            console.error('Consumer channel close failed:', closeError);
          });
        });
      },
      { noAck: false },
    );

    consumerTag = consumeResult.consumerTag;

    console.info(
      `[consumer:${options.serviceName}] Listening on ${options.queue}`,
    );

    async function processMessage(
      message: ConsumeMessage,
    ): Promise<void> {
      let event: EventEnvelope;

      try {
        const rawPayload: unknown = JSON.parse(
          message.content.toString('utf8'),
        );

        event = parseEvent(rawPayload);
      } catch (error) {
        console.error(
          `[consumer:${options.serviceName}] Invalid event envelope`,
          error,
        );

        await publishToDeadLetterQueue(
          publisherChannel,
          options.queue,
          message,
        );

        consumerChannel!.ack(message);
        return;
      }

      try {
        await processInboxEvent(
          options.database,
          `${options.serviceName}:${options.queue}`,
          event,
          (transaction) => options.handler(event, transaction),
        );

        consumerChannel!.ack(message);
      } catch (error) {
        console.error(
          `[consumer:${options.serviceName}] Handler failed for ${event.eventId}`,
          error,
        );

        const retryPublished = await publishRetry(
          publisherChannel,
          options.queue,
          message,
        );

        if (retryPublished) {
          consumerChannel!.ack(message);
          return;
        }

        await publishToDeadLetterQueue(
          publisherChannel,
          options.queue,
          message,
        );

        consumerChannel!.ack(message);
      }
    }

    return {
      shutdown(): Promise<void> {
        if (shutdownPromise) return shutdownPromise;

        shutdownPromise = (async () => {
          active = false;

          if (consumerTag && consumerChannel) {
            await consumerChannel.cancel(consumerTag).catch(() => {});
          }

          if (consumerChannel) {
            await consumerChannel.close().catch(() => {});
          }

          await closeRabbitMQ(
            publisherChannel,
            connection,
          );
        })();

        return shutdownPromise;
      },
    };
  } catch (error) {
    active = false;

    await consumerChannel?.close().catch(() => {});
    await closeRabbitMQ(
      publisherChannel,
      connection,
    ).catch(() => {});

    throw error;
  }
}
