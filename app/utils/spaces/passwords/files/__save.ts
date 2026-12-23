import type { PasswordVaultClient } from "~/types/spaces/values/passwords/client.js";
import type { PasswordVaultAccess } from "~~/shared/types/spaces/values/passwords/index.js";

import passwordBackup from "~/utils/spaces/passwords/backup/index.js";

import encoder from "./__encoder.js";
import extractEntry from "./__extractEntry.js";

type Bytes = Uint8Array<ArrayBuffer>;

/**
 * Export one vault revision to a writable file or a browser download.
 *
 * @param api - Client scoped to the file dialog
 * @param auth - Access snapshot for all pages
 * @param secured - Select encrypted Better output when true, plain CSV
 *   otherwise
 * @param password - Independent file password, ignored for CSV
 * @param signal - Lifetime of the export
 * @param advance - Receives the number of processed entries
 */
export default async function (
  api: PasswordVaultClient,
  auth: PasswordVaultAccess,
  secured: boolean,
  password: string,
  signal: AbortSignal,
  advance: (count: number) => void,
) {
  const suggestedName =
    "backup-" +
    new Date().toISOString().slice(0, 10) +
    (secured ? ".passwords.better" : ".csv");

  const picker = (
    globalThis as typeof globalThis & {
      showSaveFilePicker?: (options: {
        suggestedName: string;
      }) => Promise<FileSystemFileHandle>;
    }
  ).showSaveFilePicker;

  const handle = picker
    ? await picker.call(globalThis, {
        suggestedName,
      })
    : null;
  signal.throwIfAborted();

  const sink = await handle?.createWritable();
  const parts: Bytes[] = [];

  /**
   * Stream a chunk to disk or buffer it for a single browser download.
   *
   * @param bytes - Encoded CSV or encrypted backup chunk
   */
  async function write(bytes: Bytes) {
    signal.throwIfAborted();

    if (sink) {
      await sink.write(bytes);
    } else {
      parts.push(bytes);
    }
  }

  try {
    signal.throwIfAborted();

    const backup = secured
      ? await passwordBackup.createWriter(password, write, signal)
      : null;
    const passwordCsv = secured
      ? null
      : (await import("~/utils/spaces/passwords/csv/index.js")).default;

    if (passwordCsv) {
      await write(encoder.encode("login,password,description\r\n"));
    }

    let count = 0;

    for await (const page of api.getPages(auth, "full", false, signal)) {
      const rows = page.rows.map(extractEntry);

      if (backup) {
        await backup.append(rows);
      }

      if (passwordCsv) {
        await write(
          encoder.encode(
            rows
              .map((record) =>
                passwordCsv.formatLine([
                  record.login,
                  record.password,
                  record.description,
                ]),
              )
              .join(""),
          ),
        );
      }

      count += rows.length;
      advance(count);
    }

    await backup?.finish();
    signal.throwIfAborted();

    if (sink) {
      await sink.close();
    } else {
      const link = document.createElement("a");
      link.href = URL.createObjectURL(
        new Blob(parts, {
          type: secured ? "application/octet-stream" : "text/csv;charset=utf-8",
        }),
      );
      link.download = suggestedName;

      try {
        link.click();
      } finally {
        setTimeout(() => URL.revokeObjectURL(link.href), 1000);
      }
    }
  } catch (error) {
    await sink?.abort().catch(() => undefined);
    throw error;
  }
}
