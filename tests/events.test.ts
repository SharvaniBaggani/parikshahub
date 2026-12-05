
import { describe, expect, it } from 'vitest';
import type { ConsumeMessage } from 'amqplib';

import {
  EventEnvelopeSchema,
  EVENT_TYPES,
  parseEvent,
  getRetryAttempt,
  getRetryDelay,
} from '../packages/events/src/index.js';

const validEvent = {
  eventId: '11111111-1111-4111-8111-111111111111',
  eventType: EVENT_TYPES.APPLICATION_SUBMITTED,
  eventVersion: 1,
  occurredAt: '2026-12-05T10:00:00.000Z',
  producer: 'application-service',
  correlationId: '22222222-2222-4222-8222-222222222222',
  payload: {
    applicationId: '33333333-3333-4333-8333-333333333333',
  },
};

describe('Shared event contracts', () => {
  it('accepts a valid event envelope', () => {
    expect(EventEnvelopeSchema.safeParse(validEvent).success).toBe(true);
  });

  it('rejects an event with an invalid event ID', () => {
    expect(
      EventEnvelopeSchema.safeParse({
        ...validEvent,
        eventId: 'not-a-uuid',
      }).success,
    ).toBe(false);
  });

  it('parses a valid event', () => {
    expect(parseEvent(validEvent).eventType).toBe(
      EVENT_TYPES.APPLICATION_SUBMITTED,
    );
  });
});

describe('RabbitMQ retry configuration', () => {
  it('uses a 5-second delay for the first retry', () => {
    expect(getRetryDelay(1)).toBe(5000);
  });

  it('uses a 30-second delay for the second retry', () => {
    expect(getRetryDelay(2)).toBe(30000);
  });

  it('uses a 2-minute delay for the third retry', () => {
    expect(getRetryDelay(3)).toBe(120000);
  });

  it('starts a message at retry attempt zero', () => {
    const message = {
      properties: { headers: {} },
    } as unknown as ConsumeMessage;

    expect(getRetryAttempt(message)).toBe(0);
  });

  it('reads the retry attempt from message headers', () => {
    const message = {
      properties: {
        headers: {
          'x-parikshahub-retry-attempt': 2,
        },
      },
    } as unknown as ConsumeMessage;

    expect(getRetryAttempt(message)).toBe(2);
  });
});
