import { fromUnix } from './time';

// Which day of the active split is suggested today.

/** The day after `lastDayId` in the split's order, wrapping round. The first day if none was done. */
export function nextInRotation(dayIds: readonly string[], lastDayId: string | null): string | null {
  if (dayIds.length === 0) return null;
  const last = lastDayId === null ? -1 : dayIds.indexOf(lastDayId);
  return dayIds[(last + 1) % dayIds.length];
}

/** The weekday in local time as split_schedule stores it: 0 = Monday … 6 = Sunday. */
export function weekdayIndex(unix: number): number {
  return (fromUnix(unix).getDay() + 6) % 7; // getDay(): 0 = Sunday
}
