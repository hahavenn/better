import type { Transaction } from "~~/server/types/transaction.js";
import type { DbWorkspace } from "~~/server/types/workspaces/index.js";
import type { WORKSPACE_TYPES } from "~~/shared/constants/workspaces/types.js";
import type { WorkspacePerTypeDataToCreate } from "~~/shared/types/workspaces/core.js";

import NotesRepository from "~~/server/repositories/workspaces/values/notes/index.js";

import __prepareToCreate from "./__prepareToCreate.js";

type NotesToCreate = Extract<
  WorkspacePerTypeDataToCreate,
  {
    type: typeof WORKSPACE_TYPES.NOTES;
  }
>;

/**
 * Create initial Notes values inside a workspace transaction.
 *
 * @param tx - Active workspace creation transaction
 * @param workspaceId - Generated parent workspace id
 * @param values - Notes from the type-specific workspace creation payload
 * @return Repository transaction result
 */
export default async function (
  tx: Transaction,
  workspaceId: DbWorkspace["id"],
  values: NotesToCreate["values"],
) {
  const prepared = await __prepareToCreate(
    values.map((value) => ({
      ...value,
      workspaceId,
    })),
  );

  return NotesRepository.runCreateMultipleWithNotesValuesTransaction(
    tx,
    prepared,
  );
}
