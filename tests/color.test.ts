import { hexToRgb } from '../src/app/colors';

describe('hexToRgb', () => {
  it('parses 6-digit hex colors', () => {
    expect(hexToRgb('#f5bc33')).toEqual([245, 188, 51]);
    expect(hexToRgb('3b82f6')).toEqual([59, 130, 246]);
    expect(hexToRgb('#FFFFFF')).toEqual([255, 255, 255]);
  });

  it('parses 3-digit shorthand hex colors', () => {
    expect(hexToRgb('#f0a')).toEqual([255, 0, 170]);
    expect(hexToRgb('08c')).toEqual([0, 136, 204]);
  });

  it('falls back to default blue for invalid strings', () => {
    expect(hexToRgb('not-a-color')).toEqual([59, 130, 246]);
    expect(hexToRgb('')).toEqual([59, 130, 246]);
  });
});
