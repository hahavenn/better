import type { StorageOverview } from "~~/shared/types/storage.js";

/**
 * Administrative storage response shared by policy reads and updates.
 *
 * @description
 * Contains the authoritative policy, nullable database size and filesystem
 * statistics.
 * Filesystem details are exposed only after administrative access checks.
 */
export type AdminStorageResponse = StorageOverview;
