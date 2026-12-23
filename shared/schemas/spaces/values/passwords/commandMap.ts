import PasswordPageQuerySchema from "./getPage.js";
import PasswordOperationSchema from "./operation.js";
import PasswordVaultToChangeProtectionSchema from "./toChangeProtection.js";
import PasswordOperationToCommitSchema from "./toCommitOperation.js";
import PasswordEntryToCreateSchema from "./toCreate.js";
import PasswordEntriesToDeleteSchema from "./toDelete.js";
import PasswordOperationPartSchema from "./toStageOperationPart.js";
import PasswordOperationToStartSchema from "./toStartOperation.js";
import PasswordEntriesToTransferSchema from "./toTransfer.js";
import PasswordEntryToUpdateSchema from "./toUpdate.js";

/**
 * Select a strict payload schema by the operation assigned to the route.
 */
const PasswordCommandSchemaMap = {
  page: PasswordPageQuerySchema,
  create: PasswordEntryToCreateSchema,
  update: PasswordEntryToUpdateSchema,
  delete: PasswordEntriesToDeleteSchema,
  transfer: PasswordEntriesToTransferSchema,
  change: PasswordVaultToChangeProtectionSchema,
  start: PasswordOperationToStartSchema,
  part: PasswordOperationPartSchema,
  commit: PasswordOperationToCommitSchema,
  cancel: PasswordOperationSchema,
  status: PasswordOperationSchema,
};

export default PasswordCommandSchemaMap;
