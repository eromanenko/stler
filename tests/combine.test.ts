import { combineMasks } from '../src/selection/combine';

describe('combineMasks', () => {
  const base = new Uint8Array([255, 255, 0, 0]);
  const next = new Uint8Array([0, 255, 255, 0]);

  it('new mode returns a copy of next normalized to 0/255', () => {
    const out = combineMasks(base, new Uint8Array([0, 1, 200, 0]), 'new');
    expect(Array.from(out)).toEqual([0, 255, 255, 0]);
  });

  it('add mode ORs base and next', () => {
    expect(Array.from(combineMasks(base, next, 'add'))).toEqual([255, 255, 255, 0]);
    expect(Array.from(combineMasks(null, next, 'add'))).toEqual([0, 255, 255, 0]);
  });

  it('subtract mode clears pixels set in next and returns zeros when base is null', () => {
    expect(Array.from(combineMasks(base, next, 'subtract'))).toEqual([255, 0, 0, 0]);
    expect(Array.from(combineMasks(null, next, 'subtract'))).toEqual([0, 0, 0, 0]);
  });
});
