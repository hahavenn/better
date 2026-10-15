/**
 * Minimum time a loading indicator stays visible, in milliseconds
 *
 * @description
 * A request can resolve in a few milliseconds (a local database query, a
 * prefetched route), and such a short outline reads as a glitch rather than
 * as a signal. The outline is therefore held for at least this long, so every
 * load produces a brief, consistent outline instead of a flicker
 */
export const LOADING_MIN_DURATION = 150;
