import type { Transaction } from "~~/server/types/transaction.ts";
import type { DbWorkspace } from "~~/server/types/workspaces/index.ts";

import { WORKSPACE_TYPES } from "~~/shared/constants/workspaces/types.ts";

import NotesService from "~~/server/services/workspaces/values/notes/index.ts";

import NotesRepository from "./notes/index.ts";

export type DbWorkspaceWithUnpreparedValues = Omit<DbWorkspace, "type"> & {
  type: typeof WORKSPACE_TYPES.NOTES;
  values: Parameters<typeof NotesService.prepareToCreate>[0];
};

export default {
  [WORKSPACE_TYPES.NOTES]: async (
    tx: Transaction,
    workspaceId: DbWorkspace["id"],
    values: Parameters<typeof NotesService.prepareToCreate>[0],
  ) =>
    NotesRepository.runCreateMultipleWithNotesValuesTransaction(
      tx,
      await NotesService.prepareToCreate(
        values.map((v) => ({
          ...v,
          workspaceId,
        })),
      ),
    ),
};
