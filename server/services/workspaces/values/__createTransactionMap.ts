import type { RepositoryResult } from "~~/server/types/repository.js";
import type { Transaction } from "~~/server/types/transaction.js";
import type { DbWorkspace } from "~~/server/types/workspaces/index.js";
import type {
  WorkspacePerTypeDataToCreate,
  WorkspaceType,
} from "~~/shared/types/workspaces/core.js";

import { WORKSPACE_TYPES } from "~~/shared/constants/workspaces/types.js";

import NotesRepository from "~~/server/repositories/workspaces/values/notes/index.js";

import NotesService from "~~/server/services/workspaces/values/notes/index.js";

/**
 * Workspace type values create transaction adapter
 *
 * @description
 * Receives the type's values as they arrive in the create data (with
 * `workspaceId` and server-generated fields still `null`), prepares them
 * (server-generated ids and timestamps, linked to the created workspace) and
 * creates them within the given transaction — the one the workspace itself
 * is created in
 */
type ValuesCreateTransaction = (
  tx: Transaction,
  workspaceId: DbWorkspace["id"],
  values: WorkspacePerTypeDataToCreate["values"],
) => RepositoryResult<{
  success: true;
}>;

/**
 * Values create transaction adapters per workspace type
 *
 * @description
 * Single registration point for workspace type values creation: a workspace
 * type with values adds one entry here (preparing its values through its
 * service and inserting them through its repository) and the workspaces
 * service picks it up by type. A type without an entry has no values to
 * create
 */
const __valuesCreateTransactionMap: Partial<
  Record<WorkspaceType, ValuesCreateTransaction>
> = {
  [WORKSPACE_TYPES.NOTES]: async (tx, workspaceId, values) =>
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
export default __valuesCreateTransactionMap;
