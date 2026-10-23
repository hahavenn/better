import type { RepositoryResult } from "~~/server/types/repository.js";
import type { DbSpace } from "~~/server/types/spaces/index.js";
import type { Transaction } from "~~/server/types/transaction.js";
import type {
  SpacePerTypeDataToCreate,
  SpaceType,
} from "~~/shared/types/spaces/core.js";

import { SPACE_TYPES } from "~~/shared/constants/spaces/types.js";

import notesCreateTransaction from "./notes/__createTransaction.js";

/**
 * Space type values create transaction adapter
 *
 * @description
 * Receives the type's values as they arrive in the create data (with
 * `spaceId` and server-generated fields still `null`), prepares them
 * (server-generated ids and timestamps, linked to the created space) and
 * creates them within the given transaction — the one the space itself
 * is created in
 */
type ValuesCreateTransactionMap = {
  [Type in SpaceType]?: (
    tx: Transaction,
    spaceId: DbSpace["id"],
    values: Extract<
      SpacePerTypeDataToCreate,
      {
        type: Type;
      }
    >["values"],
  ) => RepositoryResult<{
    success: true;
  }>;
};

/**
 * Values create transaction adapters per space type
 *
 * @description
 * Single registration point for space type values creation: a space
 * type with values adds one entry here (preparing its values through its
 * service and inserting them through its repository) and the spaces
 * service picks it up by type. A type without an entry has no values to
 * create
 */
const __valuesCreateTransactionMap: ValuesCreateTransactionMap = {
  [SPACE_TYPES.NOTES]: notesCreateTransaction,
};
export default __valuesCreateTransactionMap;
