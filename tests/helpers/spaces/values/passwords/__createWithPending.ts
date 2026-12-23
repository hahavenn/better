import { eq } from "drizzle-orm";

import { passwordEntriesTable } from "~~/server/db/schemas/passwordEntries.js";
import { passwordOperationsTable } from "~~/server/db/schemas/passwordOperations.js";
import { passwordPendingEntriesTable } from "~~/server/db/schemas/passwordPendingEntries.js";
import { passwordVaultsTable } from "~~/server/db/schemas/passwordVaults.js";

import db from "~~/server/db/index.js";

import fixture from "./__fixture.js";

/**
 * Prepare a vault containing live data, receipts and an unfinished import.
 *
 * @return Owner credentials and counts for the four dependent tables
 */
export default async function () {
  const vault = await fixture();
  const fields = {
    login: "",
    password: "Synthetic",
    description: "",
  };
  await vault.send("create", {
    ...vault.operation(),
    fields,
  });
  const batch = vault.operation();
  await vault.send("start", {
    ...batch,
    kind: "import",
    total: 1,
    protection: null,
  });
  await vault.send("part", {
    ...batch,
    offset: 0,
    nextKey: null,
    records: [
      {
        ...fields,
        createdAt: null,
        updatedAt: null,
      },
    ],
  });
  const counts = () =>
    Promise.all(
      [
        passwordEntriesTable,
        passwordOperationsTable,
        passwordPendingEntriesTable,
        passwordVaultsTable,
      ].map((table) => db.$count(table, eq(table.spaceId, vault.id))),
    );

  return {
    vault,
    counts,
  };
}
