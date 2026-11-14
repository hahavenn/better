import { eq } from "drizzle-orm";

import { noteFileUploadsTable } from "~~/server/db/schemas/noteFileUploads.js";

import db from "~~/server/db/index.js";

/**
 * Inspect a Notes binding independently of its generic reservation.
 *
 * @param uploadId - Original identity
 * @return Binding or null after cascade deletion
 */
export default async function (uploadId: string) {
  const rows = await db
    .select()
    .from(noteFileUploadsTable)
    .where(eq(noteFileUploadsTable.uploadId, uploadId));
  return rows[0] ?? null;
}
