/**
 * Durable audio checkpoints and ownership.
 *
 * @module-tag space/notes
 * @module-tag files
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { AudioDraftMetadata } from "~~/shared/types/spaces/values/notes/recordings.js";

import createRecovery from "~~/app/utils/spaces/values/notes/recordings/recovery/index.js";

const ID = "11111111-1111-4111-8111-111111111111";
const NOTE_ID = "22222222-2222-4222-8222-222222222222";
const SPACE_ID = "33333333-3333-4333-8333-333333333333";
const NOW = "2026-11-30T00:00:00.000Z";
const __metadata = (
  overrides: Partial<AudioDraftMetadata> = {},
): AudioDraftMetadata => ({
  id: ID,
  name: "draft.wav",
  sampleRate: 48_000,
  version: 1,
  chunks: 0,
  samples: 0,
  noteId: NOTE_ID,
  spaceId: SPACE_ID,
  uploadId: null,
  createdAt: NOW,
  updatedAt: NOW,
  ...overrides,
});

// A transactional in-memory OPFS double: bytes become visible only on close.
class Directory {
  readonly kind = "directory";
  readonly directories = new Map<string, Directory>();
  readonly files = new Map<string, File>();
  fail: string | null = null;
  aborts = 0;
  getDirectoryHandle(
    name: string,
    options?: {
      create?: boolean;
    },
  ): Promise<Directory> {
    let directory = this.directories.get(name);
    if (!directory && options?.create) {
      directory = new Directory();
      this.directories.set(name, directory);
    }
    return directory
      ? Promise.resolve(directory)
      : Promise.reject(new Error("Missing directory"));
  }
  getFileHandle(
    name: string,
    options?: {
      create?: boolean;
    },
  ) {
    if (!this.files.has(name)) {
      if (!options?.create) {
        return Promise.reject(new Error("Missing file"));
      }
      this.files.set(name, new File([], name));
    }
    return Promise.resolve(new Handle(this, name));
  }
  async *entries() {
    yield* this.directories.entries();
    for (const [name] of this.files) {
      yield [
        name,
        {
          kind: "file",
        },
      ] as const;
    }
  }
  removeEntry(name: string) {
    this.directories.delete(name);
    return Promise.resolve();
  }
}
class Handle {
  private readonly directory: Directory;
  private readonly name: string;
  constructor(directory: Directory, name: string) {
    this.directory = directory;
    this.name = name;
  }
  getFile() {
    const file = this.directory.files.get(this.name);
    return file
      ? Promise.resolve(file)
      : Promise.reject(new Error("Missing file"));
  }
  createWritable() {
    return Promise.resolve(new Writable(this.directory, this.name));
  }
}
class Writable {
  private data: Blob | string = "";
  private readonly directory: Directory;
  private readonly name: string;
  constructor(directory: Directory, name: string) {
    this.directory = directory;
    this.name = name;
  }
  write(data: Blob | string) {
    if (this.name === this.directory.fail) {
      return Promise.reject(new DOMException("Full", "QuotaExceededError"));
    }
    this.data = data;
    return Promise.resolve();
  }
  close() {
    this.directory.files.set(
      this.name,
      new File(
        [
          this.data,
        ],
        this.name,
      ),
    );
    return Promise.resolve();
  }
  abort() {
    this.directory.aborts++;
    return Promise.resolve();
  }
}
let root: Directory;
beforeEach(() => {
  root = new Directory();
  vi.stubGlobal("navigator", {
    storage: {
      getDirectory: () => Promise.resolve(root),
    },
  });
});
afterEach(() => vi.unstubAllGlobals());

async function __draft(owner = "owner") {
  return (
    await (
      await root.getDirectoryHandle("better-note-recordings")
    ).getDirectoryHandle(owner)
  ).getDirectoryHandle(ID);
}

describe("audio recovery", () => {
  it("restores only the committed PCM prefix and ignores a newer orphan tail", async () => {
    const cache = createRecovery("owner");
    const metadata = __metadata({
      chunks: 1,
      samples: 2,
    });
    const file = await cache.write(
      metadata,
      new Blob([
        new Int16Array([
          100,
          -100,
        ]).buffer,
      ]),
    );
    expect(file?.size).toBe(4);
    const directory = await __draft();
    directory.files.set(
      "chunk-1.pcm",
      new File(
        [
          new Uint8Array([
            1,
            2,
          ]),
        ],
        "chunk-1.pcm",
      ),
    );
    const restored = await cache.read(ID);
    expect(restored?.metadata).toEqual(metadata);
    expect(restored?.parts.map((part) => part.size)).toEqual([
      4,
    ]);
    expect((await cache.list()).length).toBe(1);
    expect(await createRecovery("another-account").list()).toEqual([]);
    cache.close();
  });

  it.each([
    "invalid-json",
    "missing-block",
    "odd-pcm",
    "wrong-samples",
    "wrong-id",
    "future-version",
    "timestamp-without-milliseconds",
  ])("falls back from %s to the previous valid checkpoint", async (failure) => {
    const cache = createRecovery("owner");
    await cache.write(__metadata());
    await cache.write(
      __metadata({
        chunks: 1,
        samples: 1,
      }),
      new Blob([
        new Uint8Array([
          1,
          2,
        ]),
      ]),
    );
    const directory = await __draft();
    if (failure === "invalid-json") {
      directory.files.set(
        "metadata.json",
        new File(
          [
            "{",
          ],
          "metadata.json",
        ),
      );
    }
    if (failure === "missing-block") {
      directory.files.delete("chunk-0.pcm");
    }
    if (failure === "odd-pcm") {
      directory.files.set(
        "chunk-0.pcm",
        new File(
          [
            new Uint8Array([
              1,
            ]),
          ],
          "chunk-0.pcm",
        ),
      );
    }
    if (failure === "wrong-samples" || failure === "wrong-id") {
      directory.files.set(
        "metadata.json",
        new File(
          [
            JSON.stringify(
              __metadata({
                chunks: 1,
                samples: failure === "wrong-samples" ? 5 : 1,
                id: failure === "wrong-id" ? NOTE_ID : ID,
              }),
            ),
          ],
          "metadata.json",
        ),
      );
    }
    if (
      failure === "future-version" ||
      failure === "timestamp-without-milliseconds"
    ) {
      directory.files.set(
        "metadata.json",
        new File(
          [
            JSON.stringify({
              ...__metadata({
                chunks: 1,
                samples: 1,
              }),
              ...(failure === "future-version"
                ? {
                    version: 2,
                  }
                : {
                    updatedAt: "2026-11-30T00:00:00Z",
                  }),
            }),
          ],
          "metadata.json",
        ),
      );
    }
    expect((await cache.read(ID))?.metadata.chunks).toBe(0);
    cache.close();
  });

  it("keeps the previous checkpoint after a failed PCM write and aborts the writable", async () => {
    const cache = createRecovery("owner");
    await cache.write(__metadata());
    const directory = await __draft();
    directory.fail = "chunk-0.pcm";
    await expect(
      cache.write(
        __metadata({
          chunks: 1,
          samples: 1,
        }),
        new Blob([
          new Uint8Array([
            1,
            2,
          ]),
        ]),
      ),
    ).rejects.toMatchObject({
      name: "QuotaExceededError",
    });
    expect(directory.aborts).toBe(1);
    expect((await cache.read(ID))?.metadata.chunks).toBe(0);
    cache.close();
  });

  it("preserves a valid backup when the primary file is already corrupt", async () => {
    const cache = createRecovery("owner");
    await cache.write(__metadata());
    await cache.write(__metadata());
    const directory = await __draft();
    const backup = directory.files.get("metadata.backup.json");
    directory.files.set(
      "metadata.json",
      new File(
        [
          "{",
        ],
        "metadata.json",
      ),
    );
    await cache.write(__metadata());
    expect(directory.files.get("metadata.backup.json")).toBe(backup);
    cache.close();
  });

  it("deletes only the requested draft, and closure prevents stale reads/writes", async () => {
    const cache = createRecovery("owner");
    await cache.write(__metadata());
    await cache.remove(ID);
    expect(await cache.read(ID)).toBeNull();
    await cache.write(__metadata());
    cache.close();
    expect(await cache.list()).toEqual([]);
    expect(await cache.read(ID)).toBeNull();
    expect(await cache.claim(ID)).toBe(false);
    await expect(cache.write(__metadata())).rejects.toThrow("unavailable");
    await cache.remove(ID);
    expect((await createRecovery("owner").list()).length).toBe(1);
  });

  it("handles inaccessible storage without claiming persistence", async () => {
    vi.stubGlobal("navigator", {
      storage: {
        getDirectory: () =>
          Promise.resolve().then(() => {
            throw new DOMException("Denied", "SecurityError");
          }),
      },
    });
    const cache = createRecovery("owner");
    expect(await cache.read(ID)).toBeNull();
    expect(await cache.list()).toEqual([]);
    await expect(cache.write(__metadata())).rejects.toThrow("unavailable");
    cache.close();
  });

  it("holds a Web Lock through pause and releases it on explicit release/close", async () => {
    const held = new Set<string>();
    const request = vi.fn(
      async (
        name: string,
        _options: unknown,
        callback: (lock: object | null) => Promise<void>,
      ) => {
        if (held.has(name)) {
          return callback(null);
        }
        held.add(name);
        try {
          await callback({});
        } finally {
          held.delete(name);
        }
      },
    );
    vi.stubGlobal("navigator", {
      storage: {
        getDirectory: () => Promise.resolve(root),
      },
      locks: {
        request,
      },
    });
    const first = createRecovery("owner");
    const other = createRecovery("owner");
    expect(await first.claim(ID)).toBe(true);
    expect(await first.claim(ID)).toBe(true);
    expect(await other.claim(ID)).toBe(false);
    first.release(ID);
    await vi.waitFor(() => expect(held.size).toBe(0));
    expect(await other.claim(ID)).toBe(true);
    other.close();
    await vi.waitFor(() => expect(held.size).toBe(0));
    first.close();
  });
});
