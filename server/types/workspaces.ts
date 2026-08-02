import type { WORKSPACE_TYPES } from "~~/shared/constants/workspaces.js";
import type { workspacesTable } from "../db/schemas/workspaces.js";
import type NotesService from "../services/notes/index.js";

export type DbWorkspace = typeof workspacesTable.$inferSelect;

export type DbWorkspaceWithUnpreparedValues = Omit<DbWorkspace, "type"> & {
  type: typeof WORKSPACE_TYPES.NOTES;
  values: Parameters<typeof NotesService.prepareToCreate>[0];
};
