/**
 * Map CSV records to the same input shape as decoded backup entries.
 *
 * @description
 * The header sets the expected width. Pass malformed records to validation
 * with their original record numbers. CSV entries have no saved timestamps.
 * @param file - Selected CSV file
 * @param columns - Login, password and description indices, or -1 if omitted
 * @param signal - Lifetime of the current pass
 * @param visit - Validate one mapped record or report a malformed row
 */
export default async function (
  file: File,
  columns: number[],
  signal: AbortSignal,
  visit: (value: unknown, line: number) => Promise<void>,
) {
  const { default: passwordCsv } = await import(
    "~/utils/spaces/passwords/csv/index.js"
  );
  let width = 0;

  await passwordCsv.read(file, signal, async (cells, line) => {
    if (line === 1) {
      width = cells.length;
      return true;
    }

    await visit(
      cells.length === width
        ? {
            login: cells[columns[0] ?? -1] ?? "",
            password: cells[columns[1] ?? -1] ?? "",
            description: cells[columns[2] ?? -1] ?? "",
            createdAt: null,
            updatedAt: null,
          }
        : null,
      line,
    );

    return true;
  });
}
