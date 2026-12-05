import 'dotenv/config';

import {
  connectRabbitMQ,
  setupRabbitMQTopology,
  closeRabbitMQ,
} from '../packages/events/src/index.js';

async function main() {
  const url = process.env.RABBITMQ_URL;

  if (!url) {
    throw new Error('RABBITMQ_URL is missing from .env');
  }

  const broker = await connectRabbitMQ(url);

  try {
    await setupRabbitMQTopology(broker.channel);
    console.log('RabbitMQ connection successful.');
    console.log('Exchanges, queues and bindings declared successfully.');
  } finally {
    await closeRabbitMQ(broker.channel, broker.connection);
  }
}

main().catch((error: unknown) => {
  console.error('RabbitMQ verification failed:', error);
  process.exitCode = 1;
});
