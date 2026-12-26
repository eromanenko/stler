import { chaikinClosed, subdivideClosed } from '../src/vector/chaikin';
import { signedArea } from '../src/vector/polygon';
import type { Ring } from '../src/vector/types';

describe('chaikinClosed', () => {
  const square: Ring = [
    { x: 0, y: 0 },
    { x: 10, y: 0 },
    { x: 10, y: 10 },
    { x: 0, y: 10 },
  ];

  it('doubles point count per iteration when subdivision is disabled', () => {
    expect(chaikinClosed(square, 0, Infinity)).toEqual(square);
    expect(chaikinClosed(square, 1, Infinity)).toHaveLength(8);
    expect(chaikinClosed(square, 2, Infinity)).toHaveLength(16);
    expect(chaikinClosed(square, 3, Infinity)).toHaveLength(32);
  });

  it('subdivides long edges evenly with subdivideClosed', () => {
    expect(subdivideClosed(square, 4)).toHaveLength(12);
  });

  it('preserves square area between 0.8 and 1.0 after 1 iteration without subdivision', () => {
    const origArea = Math.abs(signedArea(square));
    const smoothArea = Math.abs(signedArea(chaikinClosed(square, 1, Infinity)));
    const ratio = smoothArea / origArea;
    expect(ratio).toBeGreaterThanOrEqual(0.8);
    expect(ratio).toBeLessThanOrEqual(1.0);
  });

  it('keeps area ratio >= 0.99 for a 50x50 square with default maxSegment and 2 iterations', () => {
    const bigSquare: Ring = [
      { x: 0, y: 0 },
      { x: 50, y: 0 },
      { x: 50, y: 50 },
      { x: 0, y: 50 },
    ];
    const origArea = Math.abs(signedArea(bigSquare));
    const smoothArea = Math.abs(signedArea(chaikinClosed(bigSquare, 2)));
    expect(smoothArea / origArea).toBeGreaterThanOrEqual(0.99);
  });
});
