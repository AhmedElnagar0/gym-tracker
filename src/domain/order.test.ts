import { moveInOrder, uniqueName } from './order';

describe('moveInOrder', () => {
  const ids = ['a', 'b', 'c'];
  it('swaps with the neighbour', () => {
    expect(moveInOrder(ids, 'b', 'up')).toEqual(['b', 'a', 'c']);
    expect(moveInOrder(ids, 'b', 'down')).toEqual(['a', 'c', 'b']);
    expect(ids).toEqual(['a', 'b', 'c']);
  });
  it('does nothing at the ends or for an unknown id', () => {
    expect(moveInOrder(ids, 'a', 'up')).toBeNull();
    expect(moveInOrder(ids, 'c', 'down')).toBeNull();
    expect(moveInOrder(ids, 'x', 'up')).toBeNull();
    expect(moveInOrder(ids, 'x', 'down')).toBeNull();
  });
});

describe('uniqueName', () => {
  it('numbers a name that is taken', () => {
    expect(uniqueName('PPL', [])).toBe('PPL');
    expect(uniqueName('PPL', ['ppl'])).toBe('PPL 2');
    expect(uniqueName('PPL', ['PPL', 'PPL 2'])).toBe('PPL 3');
  });
});
