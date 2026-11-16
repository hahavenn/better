/**
 * Tests for files.
 *
 * @module-tag files
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import createRecovery from "~~/app/utils/uploads/recovery/index.js";
import createTask from "~~/tests/helpers/uploads/__createTask.js";
import memoryStorage from "~~/tests/helpers/uploads/__memoryStorage.js";

let memory: ReturnType<typeof memoryStorage>;
const source = () =>
  new File(
    [
      new Uint8Array([
        1,
        2,
        3,
        4,
      ]),
    ],
    "source.bin",
    {
      type: "application/octet-stream",
    },
  );
const prefix = (owner: string, id: string) =>
  `better-upload-recovery/${owner}/${id}`;

beforeEach(() => {
  memory = memoryStorage();
  vi.stubGlobal("navigator", {
    storage: {
      getDirectory: () => Promise.resolve(memory.root),
    },
  });
  vi.stubGlobal("localStorage", memory.localStorage);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("browser original recovery", () => {
  it("streams the original and commits durable metadata without presentation state", async () => {
    const task = createTask();
    const cache = createRecovery("owner");
    expect(await cache.save(task, source())).toBe(true);
    const metadata = JSON.parse(
      memory.read(`${prefix("owner", task.id)}/metadata.json`),
    );
    expect(metadata).toMatchObject({
      version: 1,
      paused: false,
      reserved: true,
      record: {
        id: task.id,
        target: task.target,
      },
    });
    expect(metadata.record).not.toHaveProperty("gradientType");
    expect(metadata.record).not.toHaveProperty("status");
    cache.close();
    const restored = await createRecovery("owner").list();
    expect(restored).toHaveLength(1);
    expect(restored[0]?.file.name).toBe(task.name);
    const entry = restored[0];
    if (!entry) {
      throw new Error("Missing restored original");
    }
    expect(new Uint8Array(await entry.file.arrayBuffer())).toEqual(
      new Uint8Array([
        1,
        2,
        3,
        4,
      ]),
    );
    expect(await createRecovery("another-owner").list()).toEqual([]);
  });

  it("serializes source copies and publishes no metadata for an incomplete original", async () => {
    let release: (() => void) | undefined;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    const seen: string[] = [];
    memory.hooks.beforeWrite = async (path) => {
      seen.push(path);
      if (path.endsWith("original")) {
        await gate;
      }
    };
    const first = createTask();
    const second = createTask();
    const cache = createRecovery("owner");
    const saves = [
      cache.save(first, source()),
      cache.save(second, source()),
    ];
    await vi.waitFor(() => expect(seen).toHaveLength(1));
    expect(memory.files.has(`${prefix("owner", first.id)}/metadata.json`)).toBe(
      false,
    );
    expect(memory.files.has(`${prefix("owner", second.id)}/original`)).toBe(
      false,
    );
    release?.();
    expect(await Promise.all(saves)).toEqual([
      true,
      true,
    ]);
    expect((await cache.list()).map((entry) => entry.record.id)).toEqual([
      first.id,
      second.id,
    ]);
  });

  it("preserves a committed manual pause even when the next metadata write fails", async () => {
    const task = createTask();
    const cache = createRecovery("owner");
    await cache.save(task, source());
    memory.hooks.beforeWrite = () =>
      Promise.reject(new DOMException("Full", "QuotaExceededError"));
    await cache.update({
      ...task,
      status: "paused",
    });
    cache.close();
    const entries = await createRecovery("owner").list();
    expect(entries[0]?.paused).toBe(true);
    memory.hooks.beforeWrite = undefined;
    const resumed = createRecovery("owner");
    await resumed.list();
    await resumed.update(task);
    expect((await createRecovery("owner").list())[0]?.paused).toBe(false);
  });

  it("uses a valid backup after an interrupted primary rewrite", async () => {
    const task = createTask();
    const cache = createRecovery("owner");
    await cache.save(task, source());
    await cache.update({
      ...task,
      status: "paused",
    });
    const path = prefix("owner", task.id);
    expect(memory.files.has(`${path}/metadata.backup.json`)).toBe(true);
    memory.corrupt(`${path}/metadata.json`, "{broken");
    expect((await createRecovery("owner").list())[0]?.record.id).toBe(task.id);
    // A corrupt primary must not replace a previously valid backup.
    await cache.update({
      ...task,
      status: "queued",
    });
    memory.corrupt(`${path}/metadata.json`, "{broken again");
    expect((await createRecovery("owner").list())[0]?.record.id).toBe(task.id);
  });

  it.each([
    "missing",
    "truncated",
    "corrupt",
    "expired",
    "wrong-id",
    "published",
  ])(
    "discards %s cache data instead of presenting an unusable source",
    async (kind) => {
      const task = createTask();
      const cache = createRecovery("owner");
      await cache.save(task, source());
      const path = prefix("owner", task.id);
      if (kind === "missing") {
        memory.files.delete(`${path}/original`);
      }
      if (kind === "truncated") {
        memory.files.set(`${path}/original`, new Uint8Array(1));
      }
      if (kind === "corrupt") {
        memory.corrupt(`${path}/metadata.json`, "invalid");
      }
      if (kind === "expired" || kind === "wrong-id" || kind === "published") {
        const metadata = JSON.parse(memory.read(`${path}/metadata.json`));
        if (kind === "expired") {
          metadata.savedAt = new Date(
            Date.now() - 8 * 86_400_000,
          ).toISOString();
        } else if (kind === "wrong-id") {
          metadata.record.id = createTask().id;
        } else {
          metadata.record.fileId = createTask().id;
        }
        memory.corrupt(`${path}/metadata.json`, JSON.stringify(metadata));
      }
      expect(await createRecovery("owner").list()).toEqual([]);
      expect(
        [
          ...memory.files.keys(),
        ].some((key) => key.startsWith(path)),
      ).toBe(false);
    },
  );

  it("keeps optional storage denial and quota failures out of the transfer path", async () => {
    vi.stubGlobal("navigator", {});
    const unavailable = createRecovery("owner");
    expect(
      await Promise.all([
        unavailable.save(createTask(), source()),
        unavailable.save(createTask(), source()),
      ]),
    ).toEqual([
      false,
      false,
    ]);
    expect(await unavailable.list()).toEqual([]);
    vi.stubGlobal("navigator", {
      storage: {
        getDirectory: () => Promise.resolve(memory.root),
      },
    });
    memory.hooks.beforeWrite = () =>
      Promise.reject(new DOMException("Full", "QuotaExceededError"));
    const task = createTask();
    expect(await createRecovery("owner").save(task, source())).toBe(false);
    expect([
      ...memory.files.keys(),
    ]).toEqual([]);
  });

  it("removes completed or cancelled sources and the synchronous intent journal", async () => {
    const task = createTask();
    const cache = createRecovery("owner");
    await cache.save(task, source());
    await cache.update({
      ...task,
      status: "paused",
    });
    expect(await cache.remove(task.id)).toBe(true);
    expect(await cache.list()).toEqual([]);
    expect(
      memory.localStorage.getItem(
        `better.uploadRecovery.owner.${task.id}.paused`,
      ),
    ).toBeNull();
  });

  it("throttles ordinary activity but commits state transitions immediately", async () => {
    vi.useFakeTimers();
    const task = createTask();
    const cache = createRecovery("owner");
    await cache.save(task, source());
    const write = vi.fn(() => Promise.resolve(undefined));
    memory.hooks.beforeWrite = write;
    await cache.update({
      ...task,
      bytes: 2,
    });
    expect(write).not.toHaveBeenCalled();
    vi.setSystemTime(Date.now() + 60_001);
    await cache.update({
      ...task,
      bytes: 3,
    });
    expect(write).toHaveBeenCalled();
    write.mockClear();
    await cache.update({
      ...task,
      status: "paused",
    });
    expect(write).toHaveBeenCalled();
  });

  it("waits for recovery locks and aborts queued lock acquisition on close", async () => {
    const request = vi.fn(async (_name, options, callback) => {
      if (options.signal) {
        await new Promise((_resolve, reject) =>
          options.signal.addEventListener(
            "abort",
            () => reject(new DOMException("Closed", "AbortError")),
            {
              once: true,
            },
          ),
        );
      }
      return await callback({});
    });
    const task = createTask();
    const initial = createRecovery("owner");
    await initial.save(task, source());
    vi.stubGlobal("navigator", {
      storage: {
        getDirectory: () => Promise.resolve(memory.root),
      },
      locks: {
        request,
      },
    });
    const cache = createRecovery("owner");
    const pending = cache.list();
    await vi.waitFor(() => expect(request).toHaveBeenCalled());
    expect(request.mock.calls[0]?.[1]).toHaveProperty("signal");
    cache.close();
    expect(await pending).toEqual([]);
    vi.stubGlobal("navigator", {
      storage: {
        getDirectory: () => Promise.resolve(memory.root),
      },
    });
    expect((await initial.list())[0]?.record.id).toBe(task.id);
  });
});
