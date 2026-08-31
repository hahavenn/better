import type { WorkspaceDataToCreate } from "~~/shared/types/workspaces.js";

/**
 * Create base workspace data with default values
 *
 * Defaults:
 * - `afterId` = `null`
 * - `createdAt` = `"2026-04-26T15:49:30.472Z"`
 * - `description` = `"Description_1"`
 * - `id` = `null`
 * - `name` = `"Name_1"`
 * - `progressBar` = `false`
 * - `type` = `"notes"`
 * - `updatedAt` = `"2026-04-26T15:49:30.472Z"`
 * - `values` = `[]`
 *
 * @param userId - user id to set in the workspace data
 * @param overrides - optional overrides for default values
 */
export default function (
  userId: string,
  overrides?: Partial<WorkspaceDataToCreate>,
): WorkspaceDataToCreate {
  return {
    afterId: null,
    createdAt: "2026-04-26T15:49:30.472Z",
    description: "Description_1",
    id: null,
    name: "Name_1",
    progressBar: false,
    type: "notes",
    updatedAt: "2026-04-26T15:49:30.472Z",
    userId,
    values: [],
    ...overrides,
  };
}
