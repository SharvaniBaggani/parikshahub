import {
  closeRabbitMQ,
  connectRabbitMQ,
  setupRabbitMQTopology,
} from '@parikshahub/events';

import { startOutboxRelay } from './outbox-relay.js';

type RelayDatabase = Parameters<typeof startOutboxRelay>[0];

type DatabaseClient = RelayDatabase & {
  $connect(): Promise<void>;
  $disconnect(): Promise<void>;
};

export interface ReadinessResult {
  ready: boolean;
  checks: {
    database: 'ok' | 'failed';
    rabbitmq: 'ok' | 'failed';
  };
}

export interface ServiceRuntime {
  checkReadiness(): Promise<ReadinessResult>;
  shutdown(): Promise<void>;
}

export async function startServiceRuntime(
  database: DatabaseClient,
  serviceName: string,
): Promise<ServiceRuntime> {
  const rabbitUrl = process.env.RABBITMQ_URL;

  if (!rabbitUrl) {
    throw new Error('RABBITMQ_URL is not configured');
  }

  if (!serviceName.trim()) {
    throw new Error('Service name is required');
  }

  await database.$connect();

  let connection:
    | Awaited<ReturnType<typeof connectRabbitMQ>>['connection']
    | undefined;

  let publisherChannel:
    | Awaited<ReturnType<typeof connectRabbitMQ>>['channel']
    | undefined;

  try {
    const rabbit = await connectRabbitMQ(rabbitUrl);

    connection = rabbit.connection;
    publisherChannel = rabbit.channel;

    await setupRabbitMQTopology(publisherChannel);

    const controller = new AbortController();

    const relayPromise = startOutboxRelay(
      database,
      publisherChannel,
      {
        workerId: `${serviceName}-${process.pid}`,
        batchSize: 50,
        leaseSeconds: 60,
        baseRetryMs: 1000,
        maxRetryMs: 300000,
        maxAttempts: 10,
        pollIntervalMs: 1000,
      },
      controller.signal,
    );

    console.info(`[${serviceName}] Runtime started`);

    let shutdownPromise: Promise<void> | undefined;

    return {
      async checkReadiness(): Promise<ReadinessResult> {
        const checks: ReadinessResult['checks'] = {
          database: 'failed',
          rabbitmq: 'failed',
        };

        try {
          await database.$queryRawUnsafe('SELECT 1');
          checks.database = 'ok';
        } catch {
          checks.database = 'failed';
        }

        try {
          if (!connection) {
            throw new Error('RabbitMQ connection is unavailable');
          }

          const probeChannel = await connection.createChannel();
          await probeChannel.close();
          checks.rabbitmq = 'ok';
        } catch {
          checks.rabbitmq = 'failed';
        }

        return {
          ready:
            checks.database === 'ok' &&
            checks.rabbitmq === 'ok',
          checks,
        };
      },

      shutdown(): Promise<void> {
        if (shutdownPromise) return shutdownPromise;

        shutdownPromise = (async () => {
          console.info(`[${serviceName}] Shutdown started`);

          controller.abort();
          await relayPromise;

          if (publisherChannel && connection) {
            await closeRabbitMQ(publisherChannel, connection);
          }

          await database.$disconnect();

          console.info(`[${serviceName}] Shutdown completed`);
        })();

        return shutdownPromise;
      },
    };
  } catch (error) {
    if (publisherChannel && connection) {
      await closeRabbitMQ(publisherChannel, connection).catch(
        (closeError) => {
          console.error('RabbitMQ cleanup failed:', closeError);
        },
      );
    }

    await database.$disconnect().catch((disconnectError) => {
      console.error('Database cleanup failed:', disconnectError);
    });

    throw error;
  }
}
