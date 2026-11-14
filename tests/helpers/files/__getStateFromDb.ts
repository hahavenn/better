import { eq } from "drizzle-orm";

import { filesTable } from "~~/server/db/schemas/files.js";
import { fileUploadsTable } from "~~/server/db/schemas/fileUploads.js";

import db from "~~/server/db/index.js";

/**
 * Inspect generic resource persistence without feature-specific projections.
 *
 * @param id - Original or reservation identity
 * @return Current rows, explicitly null when deleted
 */
export default async function (id: string) {
  const [files, uploads] = await Promise.all([
    db.select().from(filesTable).where(eq(filesTable.id, id)),
    db.select().from(fileUploadsTable).where(eq(fileUploadsTable.id, id)),
  ]);
  return {
    file: files[0] ?? null,
    upload: uploads[0] ?? null,
  };
}
