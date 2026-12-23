import PasswordEntryFieldsSchema from "./_.js";
import PasswordTimestampSchema from "./_timestamp.js";

/**
 * Accept either an ordered timestamp pair or two nulls for a CSV row.
 */
const PasswordEntryToImportSchema = PasswordEntryFieldsSchema.extend({
  createdAt: PasswordTimestampSchema.nullable(),
  updatedAt: PasswordTimestampSchema.nullable(),
}).refine((x) =>
  x.createdAt === null
    ? x.updatedAt === null
    : x.updatedAt !== null && x.createdAt <= x.updatedAt,
);

export default PasswordEntryToImportSchema;
