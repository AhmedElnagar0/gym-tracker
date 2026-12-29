import { effectivePhoto, photoMap, shrinkTo } from './photos';

describe('effectivePhoto', () => {
  it('prefers its own photo, then the parent’s', () => {
    expect(effectivePhoto({ photoFile: 'a.jpg' }, { photoFile: 'p.jpg' })).toBe('a.jpg');
    expect(effectivePhoto({ photoFile: null }, { photoFile: 'p.jpg' })).toBe('p.jpg');
    expect(effectivePhoto({ photoFile: null }, null)).toBeNull();
  });
});

describe('photoMap', () => {
  it('gives variants their parent’s photo, but not the other way round', () => {
    const map = photoMap([
      { id: 'p1', parentId: null, photoFile: 'p1.jpg' },
      { id: 'v1', parentId: 'p1', photoFile: null },
      { id: 'v2', parentId: 'p1', photoFile: 'v2.jpg' },
      { id: 'p2', parentId: null, photoFile: null },
      { id: 'v3', parentId: 'p2', photoFile: 'v3.jpg' },
      { id: 'orphan', parentId: 'gone', photoFile: null },
    ]);
    expect(Object.fromEntries(map)).toEqual({ p1: 'p1.jpg', v1: 'p1.jpg', v2: 'v2.jpg', v3: 'v3.jpg' });
  });
});

describe('shrinkTo', () => {
  it('limits the longest side', () => {
    expect(shrinkTo(4032, 3024, 1280)).toEqual({ width: 1280 });
    expect(shrinkTo(3024, 4032, 1280)).toEqual({ height: 1280 });
    expect(shrinkTo(2000, 2000, 1280)).toEqual({ width: 1280 });
  });
  it('never enlarges', () => {
    expect(shrinkTo(1280, 960, 1280)).toBeNull();
    expect(shrinkTo(100, 50, 1280)).toBeNull();
  });
});
