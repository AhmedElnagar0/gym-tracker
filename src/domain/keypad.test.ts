import { applyKey, type KeypadKey, keypadNumber, keypadText, pressKey, REPS_RULES, WEIGHT_RULES, keyAt } from './keypad';

// Presses keys one after another, starting from `start`.
const type = (keys: KeypadKey[], rules = WEIGHT_RULES, start = '') =>
  keys.reduce((value, key) => applyKey(value, key, rules), start);

describe('applyKey (weight)', () => {
  it('types an ordinary weight', () => {
    expect(type(['6', '2', '.', '5'])).toBe('62.5');
  });

  it('allows one decimal point only', () => {
    expect(type(['6', '0', '.', '.', '5', '.'])).toBe('60.5');
  });

  it('starts "." as "0."', () => {
    expect(type(['.', '5'])).toBe('0.5');
  });

  it('allows up to two decimals (e.g. 1.25 kg plates)', () => {
    expect(type(['1', '.', '2', '5', '9'])).toBe('1.25');
  });

  it('drops a leading zero', () => {
    expect(type(['0', '0', '5'])).toBe('5');
  });

  it('allows at most four digits before the point', () => {
    expect(type(['1', '2', '3', '4', '5'])).toBe('1234');
  });

  it('backspace removes the last character; clear empties it', () => {
    expect(type(['6', '2', '.', '5', 'backspace'])).toBe('62.');
    expect(type(['6', '2', 'backspace', 'backspace', 'backspace'])).toBe('');
    expect(type(['6', '2', 'clear'])).toBe('');
  });
});

describe('applyKey (reps)', () => {
  it('ignores the decimal point', () => {
    expect(type(['8', '.', '5'], REPS_RULES)).toBe('85');
  });

  it('allows at most three digits', () => {
    expect(type(['1', '0', '0', '0'], REPS_RULES)).toBe('100');
  });
});

describe('keypadNumber / keypadText', () => {
  it('parses typed text, treating empty and "." as no value', () => {
    expect(keypadNumber('62.5')).toBe(62.5);
    expect(keypadNumber('62.')).toBe(62);
    expect(keypadNumber('0')).toBe(0);
    expect(keypadNumber('')).toBeNull();
    expect(keypadNumber('.')).toBeNull();
  });

  it('turns stored numbers back into editable text without float noise', () => {
    expect(keypadText(60)).toBe('60');
    expect(keypadText(62.5)).toBe('62.5');
    expect(keypadText(0.1 + 0.2)).toBe('0.3');
    expect(keypadText(null)).toBe('');
  });
});

describe('pressKey (selected value)', () => {
  it('replaces a selected value with the first digit', () => {
    expect(pressKey('60', true, '7', WEIGHT_RULES)).toBe('7');
    expect(pressKey('8', true, '1', REPS_RULES)).toBe('1');
  });

  it('starts a new decimal when "." is pressed on a selected value', () => {
    expect(pressKey('60', true, '.', WEIGHT_RULES)).toBe('0.');
  });

  it('clears a selected value with backspace', () => {
    expect(pressKey('62.5', true, 'backspace', WEIGHT_RULES)).toBe('');
  });

  it('adds to the value when it is not selected', () => {
    expect(pressKey('6', false, '0', WEIGHT_RULES)).toBe('60');
    expect(pressKey('62.5', false, 'backspace', WEIGHT_RULES)).toBe('62.');
  });
});

describe('fast typing', () => {
  // What the entry panel does: every key works on the state the key before it left.
  const typeInto = (value: string, keys: KeypadKey[]) =>
    keys.reduce((s, key) => ({ value: pressKey(s.value, s.selected, key, WEIGHT_RULES), selected: false }), {
      value,
      selected: true,
    }).value;

  it('keeps every digit when the first one replaces a selected value', () => {
    expect(typeInto('60', ['7', '2', '.', '5'])).toBe('72.5');
  });
});

describe('keyAt', () => {
  // As drawn on a phone: three 114-wide keys and four 60-high rows, 8 apart.
  const pad = { width: 358, height: 264 };
  const rows = ['123', '456', '789'];

  it('finds each key over its whole area', () => {
    rows.forEach((row, r) =>
      [...row].forEach((key, k) => {
        const [left, top] = [k * 122, r * 68];
        for (const [x, y] of [[1, 1], [57, 30], [113, 59]]) expect(keyAt(left + x, top + y, pad)).toBe(key);
      }),
    );
    expect(keyAt(57, 234, pad)).toBe('.');
    expect(keyAt(179, 234, pad)).toBe('0');
    expect(keyAt(301, 234, pad)).toBe('backspace');
  });

  it('gives the gaps and edges to a neighbouring key', () => {
    expect(['4', '5']).toContain(keyAt(118, 98, pad));
    expect(['5', '8']).toContain(keyAt(179, 132, pad));
    expect(keyAt(-3, -3, pad)).toBe('1');
    expect(keyAt(360, 266, pad)).toBe('backspace');
  });
});
