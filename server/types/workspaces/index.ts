import type { workspacesTable } from "~~/server/db/schemas/workspaces.js";

export type DbWorkspace = typeof workspacesTable.$inferSelect;
