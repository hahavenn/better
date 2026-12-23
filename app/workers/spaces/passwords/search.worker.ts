/**
 * Keep the password table responsive during local searches.
 *
 * @description
 * Normalize and compare logins and descriptions one row at a time off the
 * main thread. Return only matching entry IDs so the table can filter the
 * rows it already holds. The table terminates the worker when the search ends.
 */

import type { PasswordEntryRow } from "~~/shared/types/spaces/values/passwords/index.js";

function normalize(text: string | null) {
  return text?.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "") ?? "";
}

globalThis.onmessage = ({
  data,
}: MessageEvent<{
  rows: PasswordEntryRow[];
  query: string;
}>) => {
  const query = normalize(data.query);
  globalThis.postMessage(
    data.rows
      .filter(
        (row) =>
          !query ||
          normalize(row.login).includes(query) ||
          normalize(row.description).includes(query),
      )
      .map((row) => row.id),
  );
};
