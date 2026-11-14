import BrowserUploadRecoverySchema from "~~/shared/schemas/files/browserRecovery.js";

/**
 * Read committed metadata, retaining a backup across interrupted rewrites.
 *
 * @param directory - Upload directory whose original was fully copied
 * @return Valid metadata, or null when neither committed version is usable
 */
export default async function (directory: FileSystemDirectoryHandle) {
  const records = await Promise.all(
    [
      "metadata.json",
      "metadata.backup.json",
    ].map(async (name) => {
      try {
        const file = await (await directory.getFileHandle(name)).getFile();
        const result = BrowserUploadRecoverySchema.safeParse(
          JSON.parse(await file.text()),
        );
        return result.success ? result.data : null;
      } catch {
        // A browser close can interrupt a rewrite; the prior commit may survive.
        return null;
      }
    }),
  );
  return records.find((record) => record !== null) ?? null;
}
