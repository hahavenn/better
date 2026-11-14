import { expect, type Page } from "@playwright/test";

/**
 * Wait for the browser to commit an original before simulating a restart.
 *
 * @param page - Page owning the OPFS namespace
 * @param ownerId - Authenticated test account
 * @param id - Reserved transfer identity
 * @param size - Complete original length
 */
export default async function (
  page: Page,
  ownerId: string,
  id: string,
  size: number,
) {
  await expect
    .poll(
      async () =>
        await page.evaluate(
          async ({ ownerId: accountId, id: uploadId, size: expectedSize }) => {
            try {
              const root = await navigator.storage.getDirectory();
              const uploads = await root.getDirectoryHandle(
                "better-upload-recovery",
              );
              const account = await uploads.getDirectoryHandle(accountId);
              const task = await account.getDirectoryHandle(uploadId);
              const marker = await (
                await task.getFileHandle("metadata.json")
              ).getFile();
              const metadata = JSON.parse(await marker.text());
              const source = await (
                await task.getFileHandle("original")
              ).getFile();
              return (
                metadata.record.id === uploadId && source.size === expectedSize
              );
            } catch {
              return false;
            }
          },
          {
            ownerId,
            id,
            size,
          },
        ),
    )
    .toBe(true);
}
