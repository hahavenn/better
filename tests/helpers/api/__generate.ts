import { v4 } from "uuid";

/**
 * Generate a unique string (UUID v4).
 * Use it when tests require distinct names, usernames, etc.
 * to avoid collisions between test runs.
 */
export default function (): string {
  return v4();
}
