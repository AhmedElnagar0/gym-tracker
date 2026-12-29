import { WEEKDAY_NAMES } from './constants';
import { nextInRotation, weekdayIndex } from './rotation';
import { toUnix } from './time';

describe('nextInRotation', () => {
  const days = ['push', 'pull', 'legs'];
  it('starts with the first day', () => expect(nextInRotation(days, null)).toBe('push'));
  it('follows the last one done', () => expect(nextInRotation(days, 'push')).toBe('pull'));
  it('wraps round', () => expect(nextInRotation(days, 'legs')).toBe('push'));
  it('starts over if the last day is not in the split any more', () => expect(nextInRotation(days, 'gone')).toBe('push'));
  it('has nothing to suggest without days', () => expect(nextInRotation([], 'push')).toBeNull());
  it('repeats a single day', () => expect(nextInRotation(['a'], 'a')).toBe('a'));
});

describe('weekdayIndex', () => {
  it('counts from Monday', () => {
    // 28 Dec 2026 is a Monday.
    for (let i = 0; i < 7; i++) {
      expect(WEEKDAY_NAMES[weekdayIndex(toUnix(new Date(2026, 11, 28 + i, 0, 5)))]).toBe(WEEKDAY_NAMES[i]);
      expect(weekdayIndex(toUnix(new Date(2026, 11, 28 + i, 23, 55)))).toBe(i);
    }
  });
});
