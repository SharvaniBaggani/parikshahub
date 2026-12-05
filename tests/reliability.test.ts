import { describe, expect, it, vi } from 'vitest';
import { processInboxEvent } from '../packages/shared/src/reliability.js';

const event = {
  eventId: '11111111-1111-4111-8111-111111111111', eventType: 'application.submitted',
  eventVersion: 1, occurredAt: '2026-12-05T10:00:00.000Z', producer: 'test',
  correlationId: '22222222-2222-4222-8222-222222222222', payload: {},
};

describe('Inbox transaction idempotency', () => {
  it('runs a new event once', async () => {
    const handler = vi.fn(async () => 'processed');
    const database = { $transaction: async (callback: any) => callback({ inboxEvent: { createMany: async () => ({ count: 1 }) } }) } as any;
    await expect(processInboxEvent(database, 'test-consumer', event, handler)).resolves.toEqual({ duplicate: false, result: 'processed' });
    expect(handler).toHaveBeenCalledOnce();
  });

  it('skips duplicate events without invoking the handler', async () => {
    const handler = vi.fn();
    const database = { $transaction: async (callback: any) => callback({ inboxEvent: { createMany: async () => ({ count: 0 }) } }) } as any;
    await expect(processInboxEvent(database, 'test-consumer', event, handler)).resolves.toEqual({ duplicate: true });
    expect(handler).not.toHaveBeenCalled();
  });
});
