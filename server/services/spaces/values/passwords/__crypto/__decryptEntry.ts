import type {
  DbPasswordEntry,
  DbPasswordVault,
} from "~~/server/types/spaces/values/passwords/index.js";

import PasswordEntryFieldsSchema from "~~/shared/schemas/spaces/values/passwords/_.js";

import getRowContext from "./__getRowContext.js";
import open from "./__open.js";

/**
 * Authenticate the row and validate its decoded fields.
 *
 * @param vault - Vault providing the expected encryption context
 * @param key - Verified data key
 * @param row - Encrypted row read from this vault
 * @return Plaintext fields for the current request
 */
export default function (
  vault: DbPasswordVault,
  key: Buffer,
  row: DbPasswordEntry,
) {
  const data = open(row, key, getRowContext(vault, row));

  try {
    return PasswordEntryFieldsSchema.parse(JSON.parse(data.toString("utf8")));
  } finally {
    data.fill(0);
  }
}
