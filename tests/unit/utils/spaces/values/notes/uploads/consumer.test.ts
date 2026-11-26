/**
 * Notes space tests.
 *
 * @module-tag space/notes
 * @module-tag files
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

import createConsumer from "~~/app/utils/spaces/values/notes/uploads/consumer/index.js";
import createTarget from "~~/app/utils/spaces/values/notes/uploads/createTarget.js";
import readTarget from "~~/app/utils/spaces/values/notes/uploads/readTarget.js";
import createFile from "~~/tests/helpers/files/__createBaseData.js";
import createTask from "~~/tests/helpers/uploads/__createTask.js";

const mocks = vi.hoisted(() => ({
  request: vi.fn(),
  navigate: vi.fn(),
  refresh: vi.fn(),
  active: {
    activeId: "",
    setActive: vi.fn(),
  },
  destination: {
    destinationNoteId: null as string | null,
  },
}));
vi.mock("#imports", () => ({
  navigateTo: mocks.navigate,
  useLocalePath: () => (path: string) => `/en${path}`,
}));
vi.mock("~~/app/composables/useSafeFetch.js", () => ({
  default: () => mocks.request,
}));
vi.mock("~~/app/stores/spaces/active.js", () => ({
  default: () => mocks.active,
}));
vi.mock("~~/app/stores/spaces/index.js", () => ({
  default: () => ({
    fetchFull: mocks.refresh,
  }),
}));
vi.mock("~~/app/stores/spaces/values/notes/uploads.js", () => ({
  default: () => mocks.destination,
}));

beforeEach(() => {
  vi.resetAllMocks();
  mocks.active.activeId = "";
  mocks.destination.destinationNoteId = null;
});

describe("Notes upload consumer", () => {
  it("keeps destination fields opaque in the generic envelope and validates them on read", () => {
    const destination = {
      noteId: createFile().id,
      spaceId: createFile().id,
    };
    const target = createTarget(destination);
    expect(target.key).toBe(destination.noteId);
    expect(readTarget(target)).toEqual({
      ...destination,
      replacement: null,
    });
    expect(
      readTarget({
        ...target,
        consumer: "unrelated",
      }),
    ).toBeNull();
    expect(
      readTarget({
        ...target,
        context: {
          noteId: "invalid",
        },
      }),
    ).toBeNull();
  });

  it("normalizes reservation and restore DTOs without leaking Notes fields", async () => {
    const destination = {
      noteId: createFile().id,
      spaceId: createFile().id,
    };
    const task = createTask({
      target: createTarget(destination),
    });
    mocks.request.mockResolvedValue({
      ok: true,
      data: [
        {
          ...task,
          ...destination,
          itemId: null,
        },
      ],
    });
    const adapter = createConsumer();
    const reserved = await adapter.reserve([
      task,
    ]);
    expect(reserved.ok).toBe(true);
    if (!reserved.ok) {
      throw new Error("Unexpected reservation failure");
    }
    expect(reserved.data[0]?.target).toEqual(task.target);
    expect(reserved.data[0]).not.toHaveProperty("noteId");
    expect(reserved.data[0]).not.toHaveProperty("spaceId");
    expect(reserved.data[0]).not.toHaveProperty("status");
    expect(await adapter.restore()).toEqual(reserved);
    expect(mocks.request.mock.calls[0]?.[1].body).toEqual({
      ...destination,
      replacement: null,
      files: [
        {
          id: task.id,
          name: task.name,
          size: task.size,
          mime: task.mime,
        },
      ],
    });
  });

  it("uses the authoritative moved destination on publication and refreshes only its active space", async () => {
    const destination = {
      noteId: createFile().id,
      spaceId: createFile().id,
    };
    const task = createTask({
      target: createTarget(destination),
    });
    const moved = {
      ...destination,
      spaceId: createFile().id,
    };
    mocks.request.mockResolvedValue({
      ok: true,
      data: {
        ...moved,
        itemId: createFile().id,
      },
    });
    const adapter = createConsumer();
    const result = await adapter.finish(task, new AbortController().signal);
    expect(result).toEqual({
      ok: true,
      data: {
        fileId: task.id,
        target: createTarget(moved),
      },
    });
    const completed = {
      ...task,
      target: createTarget(moved),
    };
    await adapter.onComplete?.(completed);
    expect(mocks.refresh).not.toHaveBeenCalled();
    mocks.active.activeId = moved.spaceId;
    await adapter.onComplete?.(completed);
    expect(mocks.refresh).toHaveBeenCalledWith(moved.spaceId, {
      onError: "silent",
    });
    await adapter.open?.(completed);
    expect(mocks.destination.destinationNoteId).toBe(moved.noteId);
    expect(mocks.active.setActive).toHaveBeenCalledWith(moved.spaceId);
    expect(mocks.navigate).toHaveBeenCalledWith("/en/");
  });

  it("preserves reservation, recovery and publication errors", async () => {
    const error = {
      ok: false,
      error: {
        code: 503,
        message: null,
      },
    };
    mocks.request.mockResolvedValue(error);
    const task = createTask({
      target: createTarget({
        noteId: createFile().id,
        spaceId: createFile().id,
      }),
    });
    const adapter = createConsumer();
    expect(
      await adapter.reserve([
        task,
      ]),
    ).toBe(error);
    expect(await adapter.restore()).toBe(error);
    expect(await adapter.finish(task, new AbortController().signal)).toBe(
      error,
    );
    expect(await adapter.reserve([])).toEqual({
      ok: false,
      error: {
        cancelled: false,
        code: 404,
        message: null,
      },
    });
  });

  it("keeps replacement identity through reservation, recovery and publication", async () => {
    const destination = {
      noteId: createFile().id,
      spaceId: createFile().id,
      replacement: {
        itemId: createFile().id,
        fileId: createFile().id,
      },
    };
    const target = createTarget(destination);
    expect(readTarget(target)).toEqual(destination);
    expect(target.key).toBe(
      `${destination.noteId}:${destination.replacement.itemId}`,
    );
    expect(target.key).not.toBe(
      createTarget({
        ...destination,
        replacement: null,
      }).key,
    );
    const task = createTask({
      target,
    });
    mocks.request.mockResolvedValue({
      ok: true,
      data: [
        {
          ...task,
          ...destination,
          itemId: null,
        },
      ],
    });
    const adapter = createConsumer();
    expect((await adapter.restore()).ok).toBe(true);
    const reserved = await adapter.reserve([
      task,
    ]);
    expect(reserved.ok && reserved.data[0]?.target).toEqual(target);
    expect(mocks.request.mock.calls.at(-1)?.[1].body.replacement).toEqual(
      destination.replacement,
    );
    mocks.request.mockResolvedValue({
      ok: true,
      data: {
        itemId: destination.replacement.itemId,
        noteId: destination.noteId,
        spaceId: destination.spaceId,
      },
    });
    const finished = await adapter.finish(task, new AbortController().signal);
    expect(finished.ok && finished.data.target).toEqual(target);
  });
});
