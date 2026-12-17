/**
 * Tests for files.
 *
 * @module-tag files
 */
import { createPinia, setActivePinia } from "pinia";
import type { UploadOptions } from "tus-js-client";
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  type Mock,
  vi,
} from "vitest";
import { shallowRef } from "vue";

import type { UploadConsumerAdapter } from "~~/app/types/uploads.js";

import createTask from "~~/tests/helpers/uploads/__createTask.js";

import useRequestsStore from "~~/app/stores/requests.js";
import useUploadsStore from "~~/app/stores/uploads/index.js";
import useUserSettingsStateStore from "~~/app/stores/userSettings/state.js";

const mocks = vi.hoisted(() => ({
  consumers: new Map<string, () => UploadConsumerAdapter>(),
  request: vi.fn(),
  reserve: vi.fn(),
  restore: vi.fn(),
  finish: vi.fn(),
  complete: vi.fn(),
  open: vi.fn(),
  hash: vi.fn(),
  end: vi.fn(),
  user: {
    __v_isRef: true,
    value: {
      id: "account-a",
    },
  },
  cache: {
    save: vi.fn(),
    update: vi.fn(),
    remove: vi.fn(),
    list: vi.fn(),
    close: vi.fn(),
  },
  recovery: vi.fn(),
  show: vi.fn(),
  transfers: [] as {
    file: File;
    options: UploadOptions;
    start: Mock;
    abort: Mock;
  }[],
}));

vi.mock("#imports", () => ({
  shallowRef,
  useNuxtApp: () => ({
    $i18n: {
      t: (key: string) => key,
    },
  }),
  useUserSession: () => ({
    user: mocks.user,
  }),
}));
vi.mock("~~/app/composables/useToast.js", () => ({
  default: () => ({
    show: mocks.show,
  }),
}));
vi.mock("~~/app/composables/useSafeFetch.js", () => ({
  default: () => mocks.request,
}));
vi.mock("~~/app/stores/sessionLifecycle.js", () => ({
  default: () => ({
    isEnding: false,
    end: mocks.end,
  }),
}));
vi.mock("~~/app/utils/uploads/fingerprint.js", () => ({
  default: mocks.hash,
}));
vi.mock("~~/app/utils/uploads/recovery/index.js", () => ({
  default: mocks.recovery,
}));
vi.mock("~~/app/utils/uploads/consumers/_.js", () => ({
  default: mocks.consumers,
}));
vi.mock("tus-js-client", () => ({
  Upload: vi.fn(
    class {
      file: File;
      options: UploadOptions;
      start = vi.fn();
      abort = vi.fn().mockResolvedValue(undefined);

      constructor(original: File, options: UploadOptions) {
        this.file = original;
        this.options = options;
        mocks.transfers.push(this);
      }
    },
  ),
}));

const TARGET = {
  consumer: "fixture",
  key: "destination",
  context: {
    opaque: true,
  },
};
const fail = (code: number) => ({
  ok: false,
  error: {
    code,
    message: null,
  },
});
const file = (
  name = "source.bin",
  bytes = [
    1,
    2,
    3,
    4,
  ],
) =>
  new File(
    [
      new Uint8Array(bytes),
    ],
    name,
  );

beforeEach(() => {
  vi.resetAllMocks();
  mocks.consumers.clear();
  mocks.consumers.set("fixture", () => ({
    reserve: mocks.reserve,
    restore: mocks.restore,
    finish: mocks.finish,
    onComplete: mocks.complete,
    open: mocks.open,
  }));
  setActivePinia(createPinia());
  vi.stubGlobal("navigator", {
    onLine: true,
  });
  vi.stubGlobal("betterActionLogger", {
    add: vi.fn(),
  });
  mocks.transfers.length = 0;
  mocks.user.value = {
    id: "account-a",
  };
  mocks.request.mockResolvedValue({
    ok: true,
    data: null,
  });
  mocks.hash.mockResolvedValue("a".repeat(64));
  mocks.reserve.mockImplementation((tasks) =>
    Promise.resolve({
      ok: true,
      data: tasks.map((task: object) => ({
        ...task,
        offset: 0,
      })),
    }),
  );
  mocks.restore.mockResolvedValue({
    ok: true,
    data: [],
  });
  mocks.finish.mockImplementation((task) =>
    Promise.resolve({
      ok: true,
      data: {
        fileId: task.id,
        target: TARGET,
      },
    }),
  );
  mocks.complete.mockResolvedValue(undefined);
  mocks.open.mockResolvedValue(undefined);
  mocks.recovery.mockReturnValue(mocks.cache);
  mocks.cache.list.mockResolvedValue([]);
  mocks.cache.save.mockResolvedValue(true);
  mocks.cache.update.mockResolvedValue(undefined);
  mocks.cache.remove.mockResolvedValue(true);
});

afterEach(() => {
  useUploadsStore().reset();
  vi.unstubAllGlobals();
});

async function transmitting(count = 1) {
  await vi.waitFor(() => expect(mocks.transfers).toHaveLength(count));
}

describe("upload queue", () => {
  it("pauses on 507, retains the source and refuses automatic tus retries", async () => {
    const store = useUploadsStore();
    const source = file();
    await store.enqueue(
      [
        source,
      ],
      TARGET,
    );
    await transmitting();
    const transfer = mocks.transfers[0];
    if (!transfer) {
      throw new Error("Transfer missing");
    }
    const error = {
      originalResponse: {
        getStatus: () => 507,
        getBody: () => "File storage quota exceeded",
      },
    };
    expect(
      transfer.options.onShouldRetry?.(error as never, 0, transfer.options),
    ).toBe(false);
    transfer.options.onError?.(error as never);
    await vi.waitFor(() =>
      expect(store.tasks[0]).toMatchObject({
        status: "paused",
        error: "storageQuota",
      }),
    );
    expect(mocks.show).toHaveBeenCalledExactlyOnceWith({
      type: "error",
      description: "errors.storage_quota",
    });
    expect(mocks.cache.remove).not.toHaveBeenCalled();
    const reservations = mocks.reserve.mock.calls.length;
    store.resume(store.tasks[0]?.id ?? "");
    await transmitting(2);
    expect(mocks.reserve).toHaveBeenCalledTimes(reservations);
  });
  it("reuses recoverable source IDs while retaining each new file's pairing", async () => {
    const store = useUploadsStore();
    const first = file("first");
    const second = file("second");
    await store.enqueue(
      [
        first,
      ],
      TARGET,
      [
        "source-a",
      ],
    );
    await transmitting();
    await store.enqueue(
      [
        first,
        second,
      ],
      TARGET,
      [
        "source-a",
        "source-b",
      ],
    );
    await transmitting(2);
    expect(
      store.tasks.map(({ id, name }) => ({
        id,
        name,
      })),
    ).toEqual([
      {
        id: "source-a",
        name: "first",
      },
      {
        id: "source-b",
        name: "second",
      },
    ]);
    expect(mocks.transfers.map(({ file: original }) => original)).toEqual([
      first,
      second,
    ]);
    expect(
      mocks.reserve.mock.calls.map(([tasks]) =>
        tasks.map(({ id }: { id: string }) => id),
      ),
    ).toEqual([
      [
        "source-a",
      ],
      [
        "source-b",
      ],
    ]);
    expect(mocks.cache.save).toHaveBeenCalledTimes(2);
    mocks.transfers[0]?.options.onSuccess?.({} as never);
    await vi.waitFor(() => expect(store.tasks[0]?.status).toBe("complete"));
    store.isOpen = false;
    await store.enqueue(
      [
        first,
      ],
      TARGET,
      [
        "source-a",
      ],
    );
    expect(store.isOpen).toBe(false);
    expect(mocks.reserve).toHaveBeenCalledTimes(2);
    expect(mocks.complete).toHaveBeenCalledTimes(1);
    expect(store.tasks).toHaveLength(2);
  });

  it("reserves selection order, retains originals and runs only two workers", async () => {
    const store = useUploadsStore();
    await store.enqueue(
      [
        file("first"),
        file("second"),
        file("third"),
      ],
      TARGET,
    );
    await transmitting(2);
    expect(store.tasks.map((task) => task.name)).toEqual([
      "first",
      "second",
      "third",
    ]);
    expect(
      mocks.reserve.mock.calls[0]?.[0].map(
        (task: { name: string }) => task.name,
      ),
    ).toEqual([
      "first",
      "second",
      "third",
    ]);
    expect(store.tasks.map((task) => task.status)).toEqual([
      "uploading",
      "uploading",
      "queued",
    ]);
    expect(store.isOpen).toBe(true);
    expect(store.pendingCount).toBe(3);
    expect(mocks.cache.save).toHaveBeenCalledTimes(3);
    expect(mocks.transfers[0]?.options).toMatchObject({
      chunkSize: 8_388_608,
      storeFingerprintForResuming: false,
    });
    mocks.transfers[0]?.options.onSuccess?.({} as never);
    await transmitting(3);
    expect(store.tasks[0]?.status).toBe("complete");
    expect(store.hasFile(store.tasks[0]?.id ?? "")).toBe(false);
    expect(mocks.cache.remove).toHaveBeenCalledWith(store.tasks[0]?.id);
    expect(mocks.complete).toHaveBeenCalledTimes(1);
    expect(store.tasks[1]?.gradientType).not.toBe(store.tasks[0]?.gradientType);
  });

  it("does nothing for an empty selection and rejects unknown consumers", async () => {
    const store = useUploadsStore();
    await store.enqueue([], TARGET);
    await expect(
      store.enqueue(
        [
          file(),
        ],
        {
          ...TARGET,
          consumer: "unknown",
        },
      ),
    ).rejects.toThrow("not registered");
    expect(store.tasks).toEqual([]);
    expect(mocks.reserve).not.toHaveBeenCalled();
  });

  it("retains a paused original and resumes without reserving again or rehashing", async () => {
    const store = useUploadsStore();
    await store.enqueue(
      [
        file(),
      ],
      TARGET,
    );
    await transmitting();
    const task = store.tasks[0];
    if (!task) {
      throw new Error("missing task");
    }
    store.isOpen = false;
    mocks.transfers[0]?.options.onProgress?.(2, 4);
    store.pause(task.id);
    await vi.waitFor(() =>
      expect(mocks.transfers[0]?.abort).toHaveBeenCalled(),
    );
    expect(store.tasks[0]).toMatchObject({
      status: "paused",
      bytes: 2,
      gradientType: task.gradientType,
    });
    expect(store.hasFile(task.id)).toBe(true);
    expect(store.isOpen).toBe(false);
    await store.resume(task.id);
    await transmitting(2);
    expect(mocks.reserve).toHaveBeenCalledTimes(1);
    expect(mocks.hash).toHaveBeenCalledTimes(1);
    expect(store.tasks[0]?.gradientType).toBe(task.gradientType);
  });

  it("retries offline selections as one ordered batch without resuming a manual pause", async () => {
    vi.stubGlobal("navigator", {
      onLine: false,
    });
    const store = useUploadsStore();
    await store.enqueue(
      [
        file("first"),
        file("second"),
      ],
      TARGET,
    );
    const ids = store.tasks.map((task) => task.id);
    expect(mocks.reserve).not.toHaveBeenCalled();
    expect(store.tasks.every((task) => task.status === "waiting")).toBe(true);
    store.pause(ids[1] ?? "");
    vi.stubGlobal("navigator", {
      onLine: true,
    });
    store.resumeWaiting();
    store.resumeWaiting();
    await transmitting();
    expect(mocks.reserve).toHaveBeenCalledTimes(1);
    expect(store.tasks.map((task) => task.id)).toEqual(ids);
    expect(store.tasks[1]?.status).toBe("paused");
  });

  it.each([
    [
      0,
      "waiting",
      null,
    ],
    [
      503,
      "waiting",
      null,
    ],
    [
      404,
      "expired",
      "expired",
    ],
    [
      410,
      "expired",
      "expired",
    ],
    [
      409,
      "error",
      "mismatch",
    ],
    [
      500,
      "error",
      "failed",
    ],
    [
      507,
      "paused",
      "storage",
    ],
    [
      413,
      "error",
      "tooLarge",
    ],
  ])("maps fingerprint response %i to %s", async (code, status, error) => {
    mocks.request.mockResolvedValue(fail(Number(code)));
    const store = useUploadsStore();
    await store.enqueue(
      [
        file(),
      ],
      TARGET,
    );
    await vi.waitFor(() =>
      expect(store.tasks[0]).toMatchObject({
        status,
        error,
      }),
    );
    expect(mocks.transfers).toHaveLength(0);
    expect(mocks.finish).not.toHaveBeenCalled();
  });

  it("keeps finalization in its worker slot and prevents pause/cancel/resume", async () => {
    let finish: ((value: unknown) => void) | undefined;
    mocks.finish.mockImplementation(
      () =>
        new Promise((resolve) => {
          finish = resolve;
        }),
    );
    const store = useUploadsStore();
    await store.enqueue(
      [
        file(),
      ],
      TARGET,
    );
    await transmitting();
    mocks.transfers[0]?.options.onSuccess?.({} as never);
    await vi.waitFor(() => expect(store.tasks[0]?.status).toBe("finalizing"));
    const id = store.tasks[0]?.id ?? "";
    store.pause(id);
    await store.cancel(id);
    await store.resume(id);
    expect(store.tasks[0]?.status).toBe("finalizing");
    expect(
      mocks.request.mock.calls.some(
        ([, options]) => options.method === "DELETE",
      ),
    ).toBe(false);
    finish?.({
      ok: true,
      data: {
        fileId: id,
        target: TARGET,
      },
    });
    await vi.waitFor(() => expect(store.tasks[0]?.status).toBe("complete"));
    store.clearCompleted();
    expect(store.tasks).toEqual([]);
  });

  it("ignores stale transport callbacks and reservation responses after reset", async () => {
    const store = useUploadsStore();
    await store.enqueue(
      [
        file(),
      ],
      TARGET,
    );
    await transmitting();
    const old = mocks.transfers[0];
    store.reset();
    old?.options.onProgress?.(4, 4);
    old?.options.onSuccess?.({} as never);
    await Promise.resolve();
    expect(store.tasks).toEqual([]);
    expect(mocks.finish).not.toHaveBeenCalled();
    expect(mocks.cache.close).toHaveBeenCalled();
    let reserve: ((value: unknown) => void) | undefined;
    mocks.reserve.mockImplementation(
      () =>
        new Promise((resolve) => {
          reserve = resolve;
        }),
    );
    const pending = store.enqueue(
      [
        file(),
      ],
      TARGET,
    );
    const snapshots = [
      ...store.tasks,
    ];
    store.reset();
    reserve?.({
      ok: true,
      data: snapshots,
    });
    await pending;
    expect(store.tasks).toEqual([]);
  });

  it("ends the session on a transport unauthorized response", {
    tags: [
      "auth",
    ],
  }, async () => {
    const store = useUploadsStore();
    await store.enqueue(
      [
        file(),
      ],
      TARGET,
    );
    await transmitting();
    mocks.transfers[0]?.options.onAfterResponse?.(
      {} as never,
      {
        getStatus: () => 401,
      } as never,
    );
    expect(mocks.end).toHaveBeenCalledOnce();
  });
});

describe("automatic and manual upload recovery", () => {
  it("automatically continues a committed original from the server record", async () => {
    const task = createTask({
      size: 4,
      offset: 2,
      fingerprint: "a".repeat(64),
    });
    mocks.cache.list.mockResolvedValue([
      {
        record: task,
        file: file(),
        reserved: true,
        paused: false,
      },
    ]);
    mocks.restore.mockResolvedValue({
      ok: true,
      data: [
        task,
      ],
    });
    const store = useUploadsStore();
    await Promise.all([
      store.restore(),
      store.restore(),
    ]);
    await transmitting();
    expect(store.tasks).toHaveLength(1);
    expect(store.tasks[0]).toMatchObject({
      id: task.id,
      bytes: 2,
      status: "uploading",
    });
    expect(mocks.restore).toHaveBeenCalledOnce();
    expect(store.isOpen).toBe(false);
    expect(mocks.reserve).not.toHaveBeenCalled();
    expect(
      Reflect.get(globalThis, "betterActionLogger").add,
    ).not.toHaveBeenCalledWith("upload.resume");
    expect(mocks.recovery).toHaveBeenCalledWith("account-a");
  });

  it("preserves a durable manual pause until explicit continuation", async () => {
    const task = createTask({
      fingerprint: "a".repeat(64),
    });
    mocks.cache.list.mockResolvedValue([
      {
        record: task,
        file: file(),
        reserved: true,
        paused: true,
      },
    ]);
    mocks.restore.mockResolvedValue({
      ok: true,
      data: [
        task,
      ],
    });
    const store = useUploadsStore();
    await store.restore();
    store.resumeWaiting();
    expect(store.tasks[0]?.status).toBe("paused");
    expect(mocks.transfers).toHaveLength(0);
    await store.resume(task.id);
    await transmitting();
  });

  it("requests manual selection when the source is missing and validates size and full content", async () => {
    const task = createTask({
      fingerprint: "b".repeat(64),
    });
    mocks.restore.mockResolvedValue({
      ok: true,
      data: [
        task,
      ],
    });
    const store = useUploadsStore();
    await store.restore();
    expect(store.tasks[0]?.status).toBe("reselect");
    await store.resume(task.id);
    expect(store.tasks[0]?.status).toBe("reselect");
    await store.resume(
      task.id,
      file(
        "wrong size",
        [
          1,
        ],
      ),
    );
    expect(store.tasks[0]?.error).toBe("mismatch");
    await store.resume(task.id, file("same size, different bytes"));
    await vi.waitFor(() => expect(store.tasks[0]?.error).toBe("mismatch"));
    expect(mocks.transfers).toHaveLength(0);
    expect(store.hasFile(task.id)).toBe(false);
    mocks.hash.mockResolvedValue("b".repeat(64));
    await store.resume(task.id, file("correct"));
    await transmitting();
  });

  it("falls back to selection when an evicted cached source is unreadable", async () => {
    const task = createTask();
    const original = file();
    vi.spyOn(original, "slice").mockReturnValue({
      arrayBuffer: () => Promise.reject(new Error("evicted")),
    } as Blob);
    mocks.cache.list.mockResolvedValue([
      {
        record: task,
        file: original,
        reserved: true,
        paused: false,
      },
    ]);
    mocks.restore.mockResolvedValue({
      ok: true,
      data: [
        task,
      ],
    });
    const store = useUploadsStore();
    await store.restore();
    await vi.waitFor(() => expect(store.tasks[0]?.status).toBe("reselect"));
    expect(store.hasFile(task.id)).toBe(false);
    expect(mocks.transfers).toHaveLength(0);
  });

  it("recovers unreserved selections in cache order with their original identities", async () => {
    const first = createTask({
      name: "first",
      reserved: false,
    });
    const second = createTask({
      name: "second",
      reserved: false,
    });
    mocks.cache.list.mockResolvedValue(
      [
        first,
        second,
      ].map((record) => ({
        record,
        file: file(record.name),
        paused: false,
        reserved: false,
      })),
    );
    const store = useUploadsStore();
    await store.restore();
    await transmitting(2);
    expect(store.tasks.map((task) => task.id)).toEqual([
      first.id,
      second.id,
    ]);
    expect(mocks.reserve).toHaveBeenCalledOnce();
  });

  it("does not resurrect a task cancelled during a pending restore", async () => {
    let restore: ((value: unknown) => void) | undefined;
    mocks.restore.mockImplementation(
      () =>
        new Promise((resolve) => {
          restore = resolve;
        }),
    );
    const store = useUploadsStore();
    await store.enqueue(
      [
        file(),
      ],
      TARGET,
    );
    await transmitting();
    const task = store.tasks[0];
    const pending = store.restore();
    await vi.waitFor(() => expect(mocks.restore).toHaveBeenCalled());
    store.isOpen = false;
    await store.cancel(task?.id ?? "");
    restore?.({
      ok: true,
      data: [
        task,
      ],
    });
    await pending;
    expect(store.tasks).toEqual([]);
    expect(mocks.cache.remove).toHaveBeenCalledWith(task?.id);
    expect(store.isOpen).toBe(false);
  });

  it("does not restore a cancelled selection from a late browser cache read", async () => {
    let release: ((value: unknown) => void) | undefined;
    const store = useUploadsStore();
    await store.enqueue(
      [
        file(),
      ],
      TARGET,
    );
    await transmitting();
    const task = store.tasks[0];
    mocks.cache.list.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          release = resolve;
        }),
    );
    const pending = store.restore();
    await store.cancel(task?.id ?? "");
    release?.([
      {
        record: task,
        file: file(),
        reserved: false,
        paused: true,
      },
    ]);
    await pending;
    expect(store.tasks).toEqual([]);
  });

  it("keeps the current cancellation guard when an older restoration finishes", async () => {
    let oldRelease: ((value: unknown) => void) | undefined;
    let currentRelease: ((value: unknown) => void) | undefined;
    mocks.restore
      .mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            oldRelease = resolve;
          }),
      )
      .mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            currentRelease = resolve;
          }),
      );
    const store = useUploadsStore();
    const old = store.restore();
    await vi.waitFor(() => expect(mocks.restore).toHaveBeenCalledTimes(1));
    store.reset();
    mocks.user.value = {
      id: "account-b",
    };
    const current = store.restore();
    await vi.waitFor(() => expect(mocks.restore).toHaveBeenCalledTimes(2));
    oldRelease?.({
      ok: true,
      data: [],
    });
    await old;
    await store.enqueue(
      [
        file(),
      ],
      TARGET,
    );
    await transmitting();
    const task = store.tasks[0];
    await store.cancel(task?.id ?? "");
    currentRelease?.({
      ok: true,
      data: [
        task,
      ],
    });
    await current;
    expect(store.tasks).toEqual([]);
  });

  it("ignores restore results from the previous account generation", async () => {
    let restore: ((value: unknown) => void) | undefined;
    mocks.restore.mockImplementation(
      () =>
        new Promise((resolve) => {
          restore = resolve;
        }),
    );
    const store = useUploadsStore();
    const pending = store.restore();
    await vi.waitFor(() => expect(mocks.restore).toHaveBeenCalled());
    store.reset();
    mocks.user.value = {
      id: "account-b",
    };
    restore?.({
      ok: true,
      data: [
        createTask(),
      ],
    });
    await pending;
    expect(store.tasks).toEqual([]);
  });

  it("keeps cancellation guards until every consumer settles after a restoration rejection", async () => {
    const factory = mocks.consumers.get("fixture");
    if (!factory) {
      throw new Error("Missing fixture consumer");
    }
    let release:
      | ((value: Awaited<ReturnType<UploadConsumerAdapter["restore"]>>) => void)
      | undefined;
    const otherRestore = vi.fn(
      () =>
        new Promise<Awaited<ReturnType<UploadConsumerAdapter["restore"]>>>(
          (resolve) => {
            release = resolve;
          },
        ),
    );
    mocks.consumers.set("other", () => ({
      ...factory(),
      restore: otherRestore,
    }));
    mocks.restore.mockRejectedValueOnce(new Error("Restore failed"));
    const store = useUploadsStore();
    const pending = store.restore();
    const rejected = expect(pending).rejects.toThrow("Restore failed");
    await vi.waitFor(() => expect(otherRestore).toHaveBeenCalledOnce());
    await store.enqueue(
      [
        file(),
      ],
      {
        ...TARGET,
        consumer: "other",
      },
    );
    await transmitting();
    const task = store.tasks[0];
    if (!task) {
      throw new Error("Missing upload task");
    }
    await store.cancel(task.id);
    release?.({
      ok: true,
      data: [
        task,
      ],
    });
    await rejected;
    expect(store.tasks).toEqual([]);
    await store.restore();
    expect(mocks.restore).toHaveBeenCalledTimes(2);
    expect(otherRestore).toHaveBeenCalledOnce();
  });

  it("releases a rejected browser-cache read so restoration can retry", async () => {
    mocks.cache.list.mockRejectedValueOnce(new Error("Cache unavailable"));
    const store = useUploadsStore();
    await expect(store.restore()).rejects.toThrow("Cache unavailable");
    await store.restore();
    expect(mocks.restore).toHaveBeenCalledOnce();
  });

  it("allows a failed restoration to retry and removes abandoned reserved copies", async () => {
    const task = createTask();
    mocks.cache.list.mockResolvedValue([
      {
        record: task,
        file: file(),
        reserved: true,
        paused: false,
      },
    ]);
    mocks.restore.mockResolvedValueOnce(fail(503)).mockResolvedValue({
      ok: true,
      data: [],
    });
    const store = useUploadsStore();
    await store.restore();
    expect(mocks.cache.remove).not.toHaveBeenCalled();
    await store.restore();
    expect(mocks.restore).toHaveBeenCalledTimes(2);
    expect(mocks.cache.remove).toHaveBeenCalledWith(task.id);
  });
  it("stops transfers immediately while retaining paused originals after logout failure", {
    tags: [
      "auth",
    ],
  }, async () => {
    const store = useUploadsStore();
    const target = TARGET;
    await store.enqueue(
      [
        file(),
      ],
      target,
    );
    await vi.waitFor(() => expect(mocks.transfers).toHaveLength(1));
    const transfer = mocks.transfers[0];
    const requests = useRequestsStore();
    requests.stop();
    expect(transfer?.abort).toHaveBeenCalledOnce();
    expect(store.tasks[0]?.status).toBe("paused");
    expect(store.hasFile(store.tasks[0]?.id ?? "")).toBe(true);
    await store.enqueue(
      [
        file(),
      ],
      target,
    );
    await store.resume(store.tasks[0]?.id ?? "");
    store.resumeWaiting();
    expect(mocks.transfers).toHaveLength(1);
    requests.resume();
    await Promise.resolve();
    expect(store.tasks[0]?.status).toBe("paused");
    expect(mocks.transfers).toHaveLength(1);
  });
});

describe("uploads panel automatic expansion", {
  tags: [
    "settings",
  ],
}, () => {
  it.each([
    true,
    false,
  ])(
    "uses preference %s when adding files without collapsing an open panel",
    async (enabled) => {
      const preferences = useUserSettingsStateStore();
      preferences.settings.uploadsAutoExpandEnabled = enabled;
      const store = useUploadsStore();
      await store.enqueue(
        [
          file(),
        ],
        TARGET,
      );
      expect(store.isOpen).toBe(enabled);
      store.isOpen = true;
      preferences.settings.uploadsAutoExpandEnabled = false;
      await store.enqueue(
        [
          file("another"),
        ],
        TARGET,
      );
      expect(store.isOpen).toBe(true);
    },
  );

  it.each([
    true,
    false,
  ])(
    "uses the current preference %s only after publication of one file",
    async (enabled) => {
      const pending = Promise.withResolvers<unknown>();
      mocks.finish.mockReturnValue(pending.promise);
      const preferences = useUserSettingsStateStore();
      preferences.settings.uploadsAutoExpandEnabled = !enabled;
      const store = useUploadsStore();
      await store.enqueue(
        [
          file(),
          file("second"),
        ],
        TARGET,
      );
      await transmitting(2);
      store.isOpen = false;
      mocks.transfers[0]?.options.onProgress?.(4, 4);
      expect(store.isOpen).toBe(false);
      mocks.transfers[0]?.options.onSuccess?.({} as never);
      await vi.waitFor(() => expect(store.tasks[0]?.status).toBe("finalizing"));
      expect(store.isOpen).toBe(false);
      preferences.settings = {
        ...preferences.settings,
        uploadsAutoExpandEnabled: enabled,
      };
      expect(store.isOpen).toBe(false);
      pending.resolve({
        ok: true,
        data: {
          fileId: "published",
          target: TARGET,
        },
      });
      await vi.waitFor(() => expect(store.tasks[0]?.status).toBe("complete"));
      expect(store.isOpen).toBe(enabled);
      expect(store.pendingCount).toBe(1);
      expect(mocks.complete).toHaveBeenCalledOnce();
    },
  );

  it("does not expand after failed publication", async () => {
    mocks.finish.mockResolvedValue(fail(500));
    const store = useUploadsStore();
    await store.enqueue(
      [
        file(),
      ],
      TARGET,
    );
    await transmitting();
    store.isOpen = false;
    mocks.transfers[0]?.options.onSuccess?.({} as never);
    await vi.waitFor(() => expect(store.tasks[0]?.status).toBe("error"));
    expect(store.isOpen).toBe(false);
    expect(mocks.complete).not.toHaveBeenCalled();
  });

  it("ignores publication from a previous session", async () => {
    const pending = Promise.withResolvers<unknown>();
    mocks.finish.mockReturnValue(pending.promise);
    const store = useUploadsStore();
    await store.enqueue(
      [
        file(),
      ],
      TARGET,
    );
    await transmitting();
    mocks.transfers[0]?.options.onSuccess?.({} as never);
    await vi.waitFor(() => expect(store.tasks[0]?.status).toBe("finalizing"));
    store.reset();
    pending.resolve({
      ok: true,
      data: {
        fileId: "old-session",
        target: TARGET,
      },
    });
    await pending.promise;
    expect(store.isOpen).toBe(false);
    expect(store.tasks).toEqual([]);
    expect(mocks.complete).not.toHaveBeenCalled();
  });
});
