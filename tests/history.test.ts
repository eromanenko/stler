import {
  createHistory,
  popWithoutRedo,
  pushState,
  redoState,
  undoState,
} from '../src/state/history';

describe('history', () => {
  it('pushes, undoes, and redoes in order', () => {
    let h = createHistory<string>(30);
    h = pushState(h, 'a');
    h = pushState(h, 'b');

    const u1 = undoState(h, 'c');
    expect(u1).not.toBeNull();
    expect(u1!.value).toBe('b');

    const u2 = undoState(u1!.history, u1!.value);
    expect(u2).not.toBeNull();
    expect(u2!.value).toBe('a');

    expect(undoState(u2!.history, u2!.value)).toBeNull();

    const r1 = redoState(u2!.history, u2!.value);
    expect(r1).not.toBeNull();
    expect(r1!.value).toBe('b');

    const r2 = redoState(r1!.history, r1!.value);
    expect(r2).not.toBeNull();
    expect(r2!.value).toBe('c');

    expect(redoState(r2!.history, r2!.value)).toBeNull();
  });

  it('bounds past length to max', () => {
    let h = createHistory<number>(30);
    for (let i = 0; i < 35; i++) {
      h = pushState(h, i);
    }
    expect(h.past).toHaveLength(30);
    expect(h.past[0]).toBe(5);
    expect(h.past[29]).toBe(34);
  });

  it('pushState clears future', () => {
    let h = createHistory<string>(30);
    h = pushState(h, 'a');
    const undone = undoState(h, 'b')!;
    expect(undone.history.future).toEqual(['b']);

    const pushed = pushState(undone.history, 'a2');
    expect(pushed.future).toEqual([]);
  });

  it('popWithoutRedo pops past without touching future', () => {
    let h = createHistory<string>(30);
    h = pushState(h, 'a');
    h = pushState(h, 'b');
    const undone = undoState(h, 'c')!;
    expect(undone.history.future).toEqual(['c']);

    const popped = popWithoutRedo(undone.history)!;
    expect(popped.value).toBe('a');
    expect(popped.history.past).toEqual([]);
    expect(popped.history.future).toEqual(['c']);
  });
});
