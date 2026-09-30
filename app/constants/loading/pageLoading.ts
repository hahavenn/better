/**
 * Minimum time the page loading outline stays visible, in milliseconds
 *
 * @description
 * A navigation between pages can resolve in a few milliseconds (a prefetched
 * route, no pending data), and such a short outline reads as a glitch rather
 * than as a signal. The indicator is therefore held for at least this long, so
 * every navigation produces a brief, consistent outline
 */
export const PAGE_LOADING_MIN_DURATION = 150;
