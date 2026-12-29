// Exercise photos: which one to show, and how big to store it.

/** Longest side of a stored photo, in pixels (about 150–300 KB as JPEG). */
export const PHOTO_MAX_SIDE = 1280;
export const PHOTO_QUALITY = 0.7;

type WithPhoto = { id: string; parentId: string | null; photoFile: string | null };

/** An exercise's own photo, or its parent's if it has none. */
export function effectivePhoto(exercise: Pick<WithPhoto, 'photoFile'>, parent?: Pick<WithPhoto, 'photoFile'> | null): string | null {
  return exercise.photoFile ?? parent?.photoFile ?? null;
}

/** Exercise id → photo file to show, for a whole list of exercises. */
export function photoMap(all: readonly WithPhoto[]): Map<string, string> {
  const byId = new Map(all.map((e) => [e.id, e]));
  const photos = new Map<string, string>();
  for (const e of all) {
    const photo = effectivePhoto(e, e.parentId === null ? null : byId.get(e.parentId));
    if (photo !== null) photos.set(e.id, photo);
  }
  return photos;
}

/** The resize that brings the longest side down to `max` (keeping proportions), or null if it already fits. */
export function shrinkTo(width: number, height: number, max: number): { width: number } | { height: number } | null {
  if (Math.max(width, height) <= max) return null;
  return width >= height ? { width: max } : { height: max };
}
