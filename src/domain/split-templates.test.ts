import { SEED_EXERCISES } from '@/db/seed-data';

import { SPLIT_TEMPLATES } from './split-templates';

describe('split templates', () => {
  it('have the planned days', () => {
    expect(SPLIT_TEMPLATES.map((t) => [t.key, t.days.length])).toEqual([
      ['ppl', 6],
      ['upper-lower', 4],
      ['full-body', 3],
    ]);
  });

  it('use only seeded exercises, once per day, with at least one set', () => {
    const seeded = new Set(SEED_EXERCISES.map((e) => e.id));
    for (const day of SPLIT_TEMPLATES.flatMap((t) => t.days)) {
      const ids = day.exercises.map((e) => e.exerciseId);
      expect(ids.length).toBeGreaterThan(0);
      expect(new Set(ids).size).toBe(ids.length);
      expect(ids.every((id) => seeded.has(id))).toBe(true);
      expect(day.exercises.every((e) => e.targetSets >= 1)).toBe(true);
    }
  });

  it('name every day differently within a split', () => {
    for (const t of SPLIT_TEMPLATES) expect(new Set(t.days.map((d) => d.name)).size).toBe(t.days.length);
  });
});
