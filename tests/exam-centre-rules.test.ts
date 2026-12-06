import { describe, expect, it } from 'vitest';
import { canReduceCapacity, scheduleRangesOverlap } from '../apps/exam-service/src/business.js';

describe('exam centre management rules', () => {
  it('rejects a capacity below active allocations', () => {
    expect(canReduceCapacity(4, 3)).toBe(false);
    expect(canReduceCapacity(4, 4)).toBe(true);
  });

  it('detects overlapping schedules, including boundary dates', () => {
    expect(scheduleRangesOverlap(new Date('2026-12-01'), new Date('2026-12-03'), new Date('2026-12-03'), new Date('2026-12-04'))).toBe(true);
    expect(scheduleRangesOverlap(new Date('2026-12-01'), new Date('2026-12-03'), new Date('2026-12-04'), new Date('2026-12-05'))).toBe(false);
  });
});
