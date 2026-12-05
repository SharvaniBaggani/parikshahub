
import amqp, {
  type Channel,
  type ChannelModel,
  type ConfirmChannel,
} from 'amqplib';

import {
  RABBITMQ_BINDINGS,
  RABBITMQ_DEAD_LETTER_QUEUES,
  RABBITMQ_EXCHANGES,
  RABBITMQ_QUEUES,
  RABBITMQ_RETRY_DELAYS_MS,
  getRetryQueueName,
} from './rabbitmq-topology.js';

const DEAD_LETTER_QUEUE_MAP = [
  [RABBITMQ_QUEUES.APPLICATION, RABBITMQ_DEAD_LETTER_QUEUES.APPLICATION],
  [RABBITMQ_QUEUES.EXAM, RABBITMQ_DEAD_LETTER_QUEUES.EXAM],
  [RABBITMQ_QUEUES.ASSESSMENT, RABBITMQ_DEAD_LETTER_QUEUES.ASSESSMENT],
  [RABBITMQ_QUEUES.ALLOCATION_WORKER, RABBITMQ_DEAD_LETTER_QUEUES.ALLOCATION_WORKER],
  [RABBITMQ_QUEUES.ADMIT_CARD_WORKER, RABBITMQ_DEAD_LETTER_QUEUES.ADMIT_CARD_WORKER],
  [RABBITMQ_QUEUES.SCAN_WORKER, RABBITMQ_DEAD_LETTER_QUEUES.SCAN_WORKER],
  [RABBITMQ_QUEUES.SCORING_WORKER, RABBITMQ_DEAD_LETTER_QUEUES.SCORING_WORKER],
  [RABBITMQ_QUEUES.NOTIFICATION_WORKER, RABBITMQ_DEAD_LETTER_QUEUES.NOTIFICATION_WORKER],
] as const;

const ORIGINAL_QUEUES = DEAD_LETTER_QUEUE_MAP.map(([queue]) => queue);

export async function connectRabbitMQ(
  url: string,
): Promise<{ connection: ChannelModel; channel: ConfirmChannel }> {
  const connection = await amqp.connect(url);

  // ConfirmChannel lets publishers wait for broker acknowledgments.
  const channel = await connection.createConfirmChannel();

  return { connection, channel };
}

export async function setupRabbitMQTopology(
  channel: Channel,
): Promise<void> {
  await channel.assertExchange(RABBITMQ_EXCHANGES.EVENTS, 'topic', {
    durable: true,
  });

  await channel.assertExchange(RABBITMQ_EXCHANGES.DEAD_LETTER, 'topic', {
    durable: true,
  });

  for (const [queue, deadLetterQueue] of DEAD_LETTER_QUEUE_MAP) {
    await channel.assertQueue(deadLetterQueue, { durable: true });

    await channel.bindQueue(
      deadLetterQueue,
      RABBITMQ_EXCHANGES.DEAD_LETTER,
      queue,
    );

    await channel.assertQueue(queue, {
      durable: true,
      arguments: {
        'x-dead-letter-exchange': RABBITMQ_EXCHANGES.DEAD_LETTER,
        'x-dead-letter-routing-key': queue,
      },
    });
  }

  // Declare delayed retry queues for every original queue.
  for (const queue of ORIGINAL_QUEUES) {
    for (const [attempt, delay] of Object.entries(
      RABBITMQ_RETRY_DELAYS_MS,
    )) {
      const retryQueue = getRetryQueueName(
        queue,
        Number(attempt) as keyof typeof RABBITMQ_RETRY_DELAYS_MS,
      );

      await channel.assertQueue(retryQueue, {
        durable: true,
        arguments: {
          'x-message-ttl': delay,
          'x-dead-letter-exchange': '',
          'x-dead-letter-routing-key': queue,
        },
      });
    }
  }

  for (const binding of RABBITMQ_BINDINGS) {
    await channel.bindQueue(
      binding.queue,
      RABBITMQ_EXCHANGES.EVENTS,
      binding.routingKey,
    );
  }
}

export async function closeRabbitMQ(
  channel: Channel,
  connection: ChannelModel,
): Promise<void> {
  await channel.close().catch(() => {});
  await connection.close().catch(() => {});
}
