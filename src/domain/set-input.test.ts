import { isSetDone, type SetDraft, validateSet } from './set-input';

const draft = (overrides: Partial<SetDraft> = {}): SetDraft => ({
  weight: '60',
  reps: '8',
  rpe: null,
  setType: 'working',
  ...overrides,
});

describe('validateSet', () => {
  it('accepts a normal set', () => {
    expect(validateSet(draft({ weight: '62.5', rpe: 8.5 }))).toEqual({
      ok: true,
      value: { weightKg: 62.5, microKg: 0, reps: 8, rpe: 8.5, setType: 'working' },
    });
  });

  it('accepts 0 kg (bodyweight, or an empty bar per side)', () => {
    expect(validateSet(draft({ weight: '0' })).ok).toBe(true);
  });

  it('requires a weight', () => {
    const result = validateSet(draft({ weight: '', reps: '' }));
    expect(result).toEqual({ ok: false, errors: { weight: expect.any(String) } });
  });

  it('accepts a weight without reps, as a set that is not done', () => {
    const result = validateSet(draft({ reps: '' }));
    expect(result).toMatchObject({ ok: true, value: { weightKg: 60, reps: 0 } });
    expect(isSetDone({ reps: 0 })).toBe(false);
    expect(isSetDone({ reps: 1 })).toBe(true);
  });

  it('accepts the micro pins and nothing else', () => {
    expect(validateSet(draft({ microKg: 2 }))).toMatchObject({ ok: true, value: { weightKg: 60, microKg: 2 } });
    expect(validateSet(draft({ microKg: 5 }))).toMatchObject({ ok: false, errors: { weight: expect.any(String) } });
  });

  it('rejects 0 reps and absurd values', () => {
    expect(validateSet(draft({ reps: '0' }))).toMatchObject({ ok: false, errors: { reps: expect.any(String) } });
    expect(validateSet(draft({ weight: '1001' }))).toMatchObject({ ok: false, errors: { weight: expect.any(String) } });
  });

  it('rejects RPE outside 1–10', () => {
    expect(validateSet(draft({ rpe: 11 }))).toMatchObject({ ok: false, errors: { rpe: expect.any(String) } });
  });
});
