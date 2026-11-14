import type { UploadRecoveryMetadata } from "~/types/uploadsRecovery.js";

/**
 * Create account-owned cache state without a module-level browser singleton.
 *
 * @param ownerId - Authenticated account whose local originals may be accessed
 * @return Dependencies and serialization state for one cache instance
 */
export default function (ownerId: string) {
  const directory = (async () => {
    try {
      if (!globalThis.navigator?.storage?.getDirectory) {
        return null;
      }
      const root = await navigator.storage.getDirectory();
      const uploads = await root.getDirectoryHandle("better-upload-recovery", {
        create: true,
      });
      return await uploads.getDirectoryHandle(ownerId, {
        create: true,
      });
    } catch {
      return null;
    }
  })();

  return {
    ownerId,
    directory,
    closed: false,
    lifecycle: new AbortController(),
    position: 0,
    copies: Promise.resolve(),
    controllers: new Map<string, AbortController>(),
    pending: new Map<string, Promise<boolean>>(),
    records: new Map<string, UploadRecoveryMetadata>(),
    ready: new Set<string>(),
    writes: new Map<
      string,
      {
        signature: string;
        time: number;
      }
    >(),
  };
}
