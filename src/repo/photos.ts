import { Directory, File, Paths } from 'expo-file-system';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';

import { newId } from '@/db/ids';
import type { AppDb } from '@/db/types';
import { PHOTO_MAX_SIDE, PHOTO_QUALITY, shrinkTo } from '@/domain/photos';

import { setPhotoFile } from './exercises';
import { done, fail, type Result } from './result';

// Exercise photo files on the phone. The database stores only the file name; the files
// live in the photos/ folder and are included in backups (see ./backup.ts).

export function photosDirectory(): Directory {
  return new Directory(Paths.document, 'photos');
}

/** Where to load a photo from, or null if there is none (or its file is missing). */
export function photoUri(fileName: string | null | undefined): string | null {
  if (!fileName) return null;
  const file = new File(photosDirectory(), fileName);
  return file.exists ? file.uri : null;
}

/** Deletes a photo file. A file that can't be deleted only wastes space, so it's no error. */
export function deletePhotoFile(fileName: string | null): void {
  if (!fileName) return;
  try {
    const file = new File(photosDirectory(), fileName);
    if (file.exists) file.delete();
  } catch (e) {
    console.warn('Could not delete photo', fileName, e);
  }
}

/**
 * Shrinks a picked image, stores it as this exercise's photo and deletes the old one.
 * The old photo is removed last, so a failure at any point leaves it in place.
 */
export async function savePhoto(
  db: AppDb,
  exerciseId: string,
  image: { uri: string; width: number; height: number },
): Promise<Result> {
  const context = ImageManipulator.manipulate(image.uri);
  const size = shrinkTo(image.width, image.height, PHOTO_MAX_SIDE);
  if (size) context.resize(size);
  const rendered = await context.renderAsync();
  // Always saved again as JPEG: the picked file may be HEIC or PNG.
  const saved = new File((await rendered.saveAsync({ format: SaveFormat.JPEG, compress: PHOTO_QUALITY })).uri);

  const directory = photosDirectory();
  directory.create({ intermediates: true, idempotent: true });
  const fileName = `${newId()}.jpg`;
  await saved.move(new File(directory, fileName));

  const result = setPhotoFile(db, exerciseId, fileName);
  if (!result.ok) {
    deletePhotoFile(fileName);
    return fail(result.error);
  }
  deletePhotoFile(result.value);
  return done();
}

export function removePhoto(db: AppDb, exerciseId: string): Result {
  const result = setPhotoFile(db, exerciseId, null);
  if (!result.ok) return fail(result.error);
  deletePhotoFile(result.value);
  return done();
}
