import { v4 } from "uuid";

import type { FileMetadata } from "~~/shared/types/files.js";

/**
 * Build an original descriptor without accessing disk or the server.
 *
 * @param overrides - Explicit metadata for the scenario
 * @return Valid file metadata with an independent resource identity
 */
export default function (overrides: Partial<FileMetadata> = {}): FileMetadata {
  return {
    id: v4(),
    mime: "application/octet-stream",
    name: "original.bin",
    size: 4,
    ...overrides,
  };
}
