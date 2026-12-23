import { shallowRef } from "vue";

import type { PasswordVaultClient } from "~/types/spaces/values/passwords/client.js";
import type {
  PasswordEntryRow,
  PasswordVaultAccess,
} from "~~/shared/types/spaces/values/passwords/index.js";

const SEARCHABLE_CHARACTER = /[\p{L}\p{N}]/u;

/**
 * Search the current list without retaining a normalized copy of its fields.
 *
 * @param rows - Complete list without password values
 * @param query - Search text to normalize in the worker
 * @param signal - Lifetime of the current search
 * @return Matching IDs in the original table order
 */
async function findMatches(
  rows: PasswordEntryRow[],
  query: string,
  signal: AbortSignal,
) {
  const worker = new Worker(
    new URL("../workers/spaces/passwords/search.worker.ts", import.meta.url),
    {
      type: "module",
    },
  );

  try {
    return await new Promise<Set<string>>((resolve, reject) => {
      signal.addEventListener("abort", () => reject(signal.reason), {
        once: true,
      });
      worker.onmessage = (event: MessageEvent<string[]>) =>
        resolve(new Set(event.data));
      worker.onerror = () => reject(new Error("search"));
      worker.onmessageerror = () => reject(new Error("search"));
      worker.postMessage({
        rows,
        query,
      });
    });
  } finally {
    worker.terminate();
  }
}

/**
 * Own one complete table snapshot per unlocked password space.
 *
 * @description
 * Only opening or refreshing the vault requests entries. Search and sorting
 * work on the local snapshot. Locking releases both the source and the view.
 * @return Table state and operations scoped to this opening
 */
export default function () {
  const rows = shallowRef<PasswordEntryRow[]>([]);
  const loading = shallowRef(false);
  let entries: PasswordEntryRow[] = [];
  let search: AbortController | null = null;

  /**
   * Read the current snapshot for actions that apply beyond search results.
   *
   * @return All loaded rows without password values, or none after locking
   */
  function getAllRows(): readonly PasswordEntryRow[] {
    return entries;
  }

  /**
   * Invalidate a pending search without discarding the loaded entries.
   */
  function cancelSearch() {
    search?.abort();
    search = null;
    rows.value = [];
    loading.value = false;
  }

  /**
   * Release all entries when locking or leaving the space.
   */
  function clear() {
    cancelSearch();
    entries = [];
  }

  /**
   * Fetch the complete list ordered by creation time and ID, newest first.
   *
   * @param api - Client bound to the current space
   * @param auth - Access snapshot for the requested revision
   * @param signal - Lifetime of this opening
   */
  async function load(
    api: PasswordVaultClient,
    auth: PasswordVaultAccess,
    signal: AbortSignal,
  ) {
    const result = await api.send(
      "page",
      {
        access: auth,
        projection: "list",
        ascending: false,
        cursor: null,
        ids: null,
      },
      signal,
    );
    signal.throwIfAborted();

    if (result.cursor || result.rows.length !== result.summary.count) {
      throw new Error("incomplete");
    }

    cancelSearch();
    entries = result.rows;
  }

  /**
   * Filter and sort a copy while preserving the original creation order.
   *
   * @param query - Search text for logins and descriptions
   * @param sort - Selected column and direction
   * @param locale - Collation locale for logins
   */
  async function filter(query: string, sort: string, locale: string) {
    cancelSearch();
    const controller = new AbortController();
    search = controller;
    loading.value = true;

    try {
      const ids = SEARCHABLE_CHARACTER.test(query)
        ? await findMatches(entries, query, controller.signal)
        : null;
      controller.signal.throwIfAborted();

      const list = ids
        ? entries.filter((row) => ids.has(row.id))
        : entries.slice();

      if (sort.startsWith("login")) {
        const direction = sort === "loginAsc" ? 1 : -1;
        const compare = new Intl.Collator(locale, {
          numeric: true,
        }).compare;
        list.sort(
          (a, b) =>
            direction *
            (compare(a.login ?? "", b.login ?? "") || a.id.localeCompare(b.id)),
        );
      } else if (sort === "dateAsc") {
        list.reverse();
      }

      rows.value = list;
    } finally {
      controller.abort();

      if (search === controller) {
        search = null;
        loading.value = false;
      }
    }
  }

  return {
    load,
    getAllRows,
    rows,
    loading,
    filter,
    cancelSearch,
    clear,
  };
}
