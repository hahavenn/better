import z from "zod";

import { MAX_PASSWORD_ENTRIES } from "~~/shared/constants/spaces/values/passwords/limits.js";

import PasswordKeyBytesSchema from "./_keyBytes.js";
import PasswordOperationSchema from "./operation.js";
import PasswordEntryToImportSchema from "./toImport.js";

/**
 * Validate the offset and records of a staged import or rotation batch.
 */
const PasswordOperationPartSchema = PasswordOperationSchema.extend({
  offset: z.int().min(0).max(MAX_PASSWORD_ENTRIES),
  records: z.array(PasswordEntryToImportSchema).max(MAX_PASSWORD_ENTRIES),
  nextKey: PasswordKeyBytesSchema.nullable(),
});

export default PasswordOperationPartSchema;
