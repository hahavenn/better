/**
 * Create private disk access for one authenticated account.
 *
 * @param ownerId - Account allowed to access these local drafts
 * @return Explicitly owned storage and lock state
 */
export default function (ownerId: string) {
  // OPFS belongs to this origin; account directories separate local user drafts.
  const directory = (async () => {
    try {
      const root = await globalThis.navigator?.storage?.getDirectory();
      const drafts = await root?.getDirectoryHandle("better-note-recordings", {
        create: true,
      });
      return (
        (await drafts?.getDirectoryHandle(ownerId, {
          create: true,
        })) ?? null
      );
    } catch {
      return null;
    }
  })();
  return {
    ownerId,
    directory,
    // Async operations must recheck this after awaits before exposing or writing data.
    closed: false,
    // Stored callbacks settle lock-holder promises; the lock lasts until release.
    locks: new Map<string, () => void>(),
  };
}
