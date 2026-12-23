import BACKUP_FORMAT from "./__format.js";

/**
 * Check the file signature before choosing a decoder.
 *
 * @param file - Local file selected by the user
 * @return Whether the signature matches. Full validation occurs on import.
 */
export default async function (file: File) {
  const bytes = new Uint8Array(
    await file.slice(0, BACKUP_FORMAT.MAGIC.length).arrayBuffer(),
  );

  return BACKUP_FORMAT.MAGIC.every((b, i) => b === bytes[i]);
}
