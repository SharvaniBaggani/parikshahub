import { describe, expect, it } from 'vitest';
import { scoreAnswers } from '../apps/assessment-service/src/business.js';

describe('Assessment scoring engine', () => {
  it('records positive, negative and unanswered scoring trace', () => {
    const result = scoreAnswers([
      { number: 1, correctAnswer: 'A', points: 2, negativePoints: 0.5 },
      { number: 2, correctAnswer: 'B', points: 2, negativePoints: 0.5 },
      { number: 3, correctAnswer: 'C', points: 1, negativePoints: 1 },
    ], { '1': 'A', '2': 'D' });
    expect(result.raw).toBe(1.5);
    expect(result.wrongAnswers).toBe(1);
    expect(result.breakdown).toHaveLength(3);
  });
});
