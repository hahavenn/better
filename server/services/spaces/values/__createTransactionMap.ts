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
 * Initial values inferred from the owning type's creation schema.
 *
 * @description
 * An empty-only array or null output does not require a creation adapter.
 *
 * @template Type - The type whose initial values are selected
 */
type __ValuesToCreate<Type extends SpaceType> = Extract<
  SpacePerTypeDataToCreate,
  {
    type: Type;
  }
>["values"];

/**
 * Transaction adapters required for types accepting nonempty initial values.
 *
 * @description
 * Adapters receive the declared creation values and prepare and persist them
 * inside the parent space's transaction. Empty-only or null contracts omit
 * the adapter rather than registering a placeholder implementation.
 */
type ValuesCreateTransactionMap = {
  [Type in SpaceType as __ValuesToCreate<Type> extends null | readonly never[]
    ? never
    : Type]: (
    tx: Transaction,
    spaceId: DbSpace["id"],
    values: __ValuesToCreate<Type>,
  ) => RepositoryResult<{
    success: true;
  }>;
} & {
  [Type in SpaceType as __ValuesToCreate<Type> extends null | readonly never[]
    ? Type
    : never]?: never;
};

/**
 * Values create transaction adapters per space type
 *
 * @description
 * Single registration point for space type values creation: a space
 * type accepting nonempty initial values adds one entry here, preparing them
 * through its service and inserting them through its repository. The spaces
 * service picks it up by type. A type without an entry must declare only
 * empty or null initial values
 */
const __valuesCreateTransactionMap: ValuesCreateTransactionMap = {
  [SPACE_TYPES.NOTES]: notesCreateTransaction,
};
export default __valuesCreateTransactionMap;
