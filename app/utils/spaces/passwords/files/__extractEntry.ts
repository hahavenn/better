import type {
  PasswordEntryRow,
  PasswordEntryToImport,
} from "~~/shared/types/spaces/values/passwords/index.js";

/**
 * Select the fields used by portable backups and duplicate checks.
 *
 * @param record - Row requested with the full projection
 * @return Original fields and timestamps without the entry ID or version
 * @throws If a partial projection would silently drop a field
 */
export default function (record: PasswordEntryRow): PasswordEntryToImport {
  const { login, password, description, createdAt, updatedAt } = record;

  if (login === null || password === null || description === null) {
    throw new Error("invalid");
  }

  return {
    login,
    password,
    description,
    createdAt,
    updatedAt,
  };
}
