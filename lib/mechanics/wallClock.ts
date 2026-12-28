/** Seconds since local midnight, in the time zone of the visitor's device. */
export function secondsOfDay(now = new Date()): number {
  return now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds() + now.getMilliseconds() / 1000;
}

/** How far behind the real time the hands are when they are fitted. */
export const UNSET_BY = 130 * 60;

/**
 * Where to mount the hands so the watch reads the real time.
 *
 * The hands show `startSeconds` plus the time the movement has run, so the run
 * time is taken off here. The movement still turns the hands; this is only what
 * pulling the crown does on a real watch. `set` goes from 0 (just fitted) to 1
 * (set to the real time).
 */
export const startSecondsFor = (set: number, runTime: number, now?: Date): number =>
  secondsOfDay(now) - runTime - UNSET_BY * (1 - set);
