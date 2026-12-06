import 'dotenv/config';
import { createHmac } from 'node:crypto';
import { connectRabbitMQ, setupRabbitMQTopology, parseEvent, RABBITMQ_QUEUES } from '@parikshahub/events';

const rabbitUrl = process.env.RABBITMQ_URL;
const examUrl = process.env.EXAM_SERVICE_URL ?? 'http://localhost:4102';
const secret = process.env.INTERNAL_AUTH_SECRET;
if (!rabbitUrl || !secret) throw new Error('RABBITMQ_URL and INTERNAL_AUTH_SECRET are required');
const { connection, channel } = await connectRabbitMQ(rabbitUrl);
await setupRabbitMQTopology(channel);
const consumer = await connection.createChannel();
await consumer.prefetch(Number(process.env.ALLOCATION_WORKER_PREFETCH ?? 10));
await consumer.consume(RABBITMQ_QUEUES.ALLOCATION_WORKER, async message => {
  if (!message) return;
  try {
    const event = parseEvent(JSON.parse(message.content.toString('utf8')));
    const raw = JSON.stringify(event);
    const timestamp = String(Date.now());
    const signature = createHmac('sha256', secret).update(`${timestamp}.${raw}`).digest('base64url');
    const response = await fetch(`${examUrl}/internal/allocation-events`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-internal-timestamp': timestamp, 'x-internal-signature': signature }, body: raw, signal: AbortSignal.timeout(5000) });
    if (!response.ok) throw new Error(`Exam Service allocation handoff failed: ${response.status}`);
    consumer.ack(message);
  } catch (error) {
    console.error('[allocation-worker] processing failed; message will be retried', error);
    consumer.nack(message, false, true);
  }
});
console.info(`[allocation-worker] Listening on ${RABBITMQ_QUEUES.ALLOCATION_WORKER}`);
const shutdown = async () => { await consumer.close().catch(()=>{}); await channel.close().catch(()=>{}); await connection.close().catch(()=>{}); process.exit(0); };
process.once('SIGINT', shutdown); process.once('SIGTERM', shutdown);
