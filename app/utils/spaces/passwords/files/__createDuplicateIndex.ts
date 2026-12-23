import type { PasswordVaultClient } from "~/types/spaces/values/passwords/client.js";
import type {
  PasswordEntryFields,
  PasswordVaultAccess,
} from "~~/shared/types/spaces/values/passwords/index.js";

import passwordCrypto from "~/utils/spaces/passwords/crypto/index.js";

import encoder from "./__encoder.js";
import extractEntry from "./__extractEntry.js";

/**
 * Index potential duplicates for one import pass.
 *
 * @description
 * Keep only IDs for existing entries. Fetch full fields for matches in the
 * current batch and compare them exactly. Retain accepted file entries only
 * within this pass so later rows can match earlier ones.
 * @param api - Client scoped to the file dialog
 * @param auth - Access snapshot shared by the index and candidate lookups
 * @param signal - Lifetime of the current pass
 * @return Operations for tagging, matching and remembering accepted entries
 */
export default async function (
  api: PasswordVaultClient,
  auth: PasswordVaultAccess,
  signal: AbortSignal,
) {
  const key = await crypto.subtle.generateKey(
    {
      name: "HMAC",
      hash: "SHA-256",
    },
    false,
    [
      "sign",
    ],
  );

  const known = new Map<
    string,
    | {
        id: string;
      }
    | PasswordEntryFields
  >();

  /**
   * Identify candidates without retaining field values from the vault.
   *
   * @param record - Entry fields, excluding timestamps
   * @return Temporary tag specific to this pass
   */
  async function getTag(record: PasswordEntryFields) {
    return passwordCrypto.encodeBase64(
      new Uint8Array(
        await crypto.subtle.sign(
          "HMAC",
          key,
          encoder.encode(
            JSON.stringify([
              record.login,
              record.password,
              record.description,
            ]),
          ),
        ),
      ),
    );
  }

  for await (const page of api.getPages(auth, "full", false, signal)) {
    await Promise.all(
      page.rows.map(async (item) => {
        known.set(await getTag(extractEntry(item)), {
          id: item.id,
        });
      }),
    );
  }

  /**
   * Fetch only the vault rows needed to verify this batch.
   *
   * @param pending - Tagged candidates for one bounded batch
   * @return Predicate that also sees rows accepted earlier in this batch
   */
  async function getMatcher(
    pending: {
      tag: string;
    }[],
  ) {
    const ids = new Set<string>();

    for (const { tag } of pending) {
      const match = known.get(tag);

      if (match && "id" in match) {
        ids.add(match.id);
      }
    }

    const existing = new Map<string, PasswordEntryFields>();

    if (ids.size > 0) {
      const data = await api.send(
        "page",
        {
          access: auth,
          ids: Array.from(ids),
          cursor: null,
          ascending: false,
          projection: "full",
        },
        signal,
      );

      for (const record of data.rows) {
        existing.set(record.id, extractEntry(record));
      }
    }

    return (row: PasswordEntryFields, tag: string) => {
      const match = known.get(tag);
      const other = match && "id" in match ? existing.get(match.id) : match;

      if (match && !other) {
        throw new Error("409");
      }

      return Boolean(
        other &&
          row.login === other.login &&
          row.description === other.description &&
          row.password === other.password,
      );
    };
  }

  /**
   * Include a new file entry in subsequent exact comparisons.
   *
   * @param tag - Tag computed for this entry
   * @param row - Accepted fields within the space limit
   */
  function remember(tag: string, row: PasswordEntryFields) {
    known.set(tag, row);
  }

  return {
    getMatcher,
    getTag,
    remember,
  };
}
