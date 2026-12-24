/**
 * Tests for spaces.
 *
 * @module-tag spaces
 */
import { createPinia, setActivePinia } from "pinia";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { computed, shallowRef } from "vue";

import type { SpaceDataToCreate } from "~~/shared/types/spaces/core.js";

import { SPACES_ENDPOINTS } from "~~/shared/constants/spaces/endpoints.js";

const { requestMock } = vi.hoisted(() => ({
  requestMock: vi.fn(),
}));

vi.mock("#imports", () => ({
  computed,
  shallowRef,
}));

vi.mock("~~/app/composables/useSafeFetch.ts", () => ({
  default: () => requestMock,
}));

import useActiveSpaceStore from "~~/app/stores/spaces/active.js";
import useSpacesStore from "~~/app/stores/spaces/index.js";

const FAILURE = {
  error: {
    code: 500,
    message: "failure",
  },
  ok: false,
} as const;

describe("spaces store", () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    requestMock.mockReset();
  });

  it("opens the latest archive by archive time and returns to the chosen tab", async () => {
    const early = "2026-01-01T00:00:00.000Z";
    const late = "2026-02-01T00:00:00.000Z";
    requestMock.mockResolvedValue({
      ok: true,
      data: [
        {
          id: "older",
          archivedAt: early,
          updatedAt: late,
        },
        {
          id: "latest",
          archivedAt: late,
          updatedAt: late,
        },
        {
          id: "active",
          archivedAt: null,
          updatedAt: early,
        },
      ],
    });
    const store = useSpacesStore();
    const active = useActiveSpaceStore();
    await store.fetch();
    expect(active.activeId).toBe("active");
    store.toggleArchive();
    expect(active.activeId).toBe("latest");
    store.selectAvailableSpace("older");
    expect(store.isArchive).toBe(true);
    store.toggleArchive();
    expect(active.activeId).toBe("active");
  });

  it("keeps the current space on failure and ignores duplicate or late writes after reset", async () => {
    const store = useSpacesStore();
    const date = "2026-01-01T00:00:00.000Z";
    requestMock.mockResolvedValueOnce({
      ok: true,
      data: [
        {
          id: "current",
          archivedAt: null,
          updatedAt: date,
        },
      ],
    });
    await store.fetch();
    requestMock.mockResolvedValueOnce(FAILURE);
    expect(await store.setArchive("current", date)).toBe(false);
    expect(store.archivedSpaces).toEqual([]);
    expect(useActiveSpaceStore().activeId).toBe("current");

    requestMock.mockResolvedValueOnce({
      ok: true,
    });
    const pending = store.setArchive("current", date);
    const duplicate = store.setArchive("current", date);
    store.reset();
    expect(await pending).toBe(false);
    expect(await duplicate).toBe(false);
    expect(requestMock).toHaveBeenCalledTimes(3);
    expect(store.spaces).toEqual([]);
    expect(useActiveSpaceStore().activeId).toBeNull();
  });

  it("fetches spaces with filters and activates the latest updated one", async () => {
    const older = {
      id: "older",
      updatedAt: "2026-01-01T00:00:00.000Z",
    };
    const newer = {
      id: "newer",
      updatedAt: "2026-02-01T00:00:00.000Z",
    };
    requestMock.mockResolvedValue({
      data: [
        older,
        newer,
      ],
      ok: true,
    });
    const store = useSpacesStore();
    const options = {
      onError: "silent" as const,
    };

    await store.fetch(
      {
        type: "notes",
      },
      options,
    );

    expect(requestMock).toHaveBeenCalledWith(
      SPACES_ENDPOINTS.GET,
      {
        query: {
          type: "notes",
        },
      },
      options,
    );
    expect(store.spaces).toEqual([
      older,
      newer,
    ]);
    expect(useActiveSpaceStore().activeId).toBe("newer");
  });

  it("honors a requested space and falls back only to a loaded id", async () => {
    requestMock.mockResolvedValue({
      ok: true,
      data: [
        {
          id: "old",
          updatedAt: "2026-01-01T00:00:00.000Z",
        },
        {
          id: "new",
          updatedAt: "2026-02-01T00:00:00.000Z",
        },
      ],
    });
    const store = useSpacesStore();
    const active = useActiveSpaceStore();
    await store.fetch(undefined, {
      preferredSpaceId: "old",
    });
    expect(active.activeId).toBe("old");
    store.selectAvailableSpace("missing");
    expect(active.activeId).toBe("new");
    const request = store.fetch(undefined, {
      preferredSpaceId: "new",
    });
    active.setActive("old");
    await request;
    expect(active.activeId).toBe("old");
    requestMock.mockResolvedValue({
      ok: true,
      data: [],
    });
    await store.fetch();
    expect(active.activeId).toBeNull();
  });

  it("defers the first selection until creation finishes its handoff", async () => {
    requestMock.mockResolvedValue({
      ok: true,
      data: [
        {
          id: "created",
          updatedAt: "2026-01-01T00:00:00.000Z",
        },
      ],
    });
    const store = useSpacesStore();
    await store.fetch(undefined, {
      deferSelection: true,
    });
    expect(store.spaces[0]?.id).toBe("created");
    expect(useActiveSpaceStore().activeId).toBeNull();
  });

  it("does not replace spaces or active id when fetching fails", async () => {
    requestMock
      .mockResolvedValueOnce({
        data: [
          {
            id: "existing",
            updatedAt: "2026-01-01T00:00:00.000Z",
          },
        ],
        ok: true,
      })
      .mockResolvedValueOnce(FAILURE);
    const store = useSpacesStore();
    await store.fetch();

    await store.fetch();

    expect(store.spaces).toHaveLength(1);
    expect(useActiveSpaceStore().activeId).toBe("existing");
  });

  it("preserves an active space that remains in a refreshed list", async () => {
    requestMock.mockResolvedValue({
      data: [
        {
          id: "active",
          updatedAt: "2026-01-01T00:00:00.000Z",
        },
        {
          id: "newer",
          updatedAt: "2026-02-01T00:00:00.000Z",
        },
      ],
      ok: true,
    });
    const store = useSpacesStore();
    useActiveSpaceStore().setActive("active");

    await store.fetch();

    expect(useActiveSpaceStore().activeId).toBe("active");
  });

  it("stores full space on success and clears it on failure", async () => {
    const fullSpace = {
      id: "space-id",
      values: [],
    };
    requestMock
      .mockResolvedValueOnce({
        data: fullSpace,
        ok: true,
      })
      .mockResolvedValueOnce(FAILURE);
    const store = useSpacesStore();

    useActiveSpaceStore().activeId = "space-id";
    await store.fetchFull("space-id");
    expect(store.fullSpace).toBe(fullSpace);

    useActiveSpaceStore().activeId = "space-id";
    await store.fetchFull("space-id");
    expect(store.fullSpace).toBeNull();
  });

  it("returns another full space without replacing the rendered one", async () => {
    const rendered = {
      id: "rendered-id",
      values: [],
    };
    const another = {
      id: "another-id",
      values: [],
    };
    requestMock
      .mockResolvedValueOnce({
        data: rendered,
        ok: true,
      })
      .mockResolvedValueOnce({
        data: another,
        ok: true,
      });
    const store = useSpacesStore();

    useActiveSpaceStore().activeId = "rendered-id";
    await store.fetchFull("rendered-id");
    const result = await store.getFull("another-id");

    expect(result).toEqual({
      data: another,
      ok: true,
    });
    expect(store.fullSpace).toBe(rendered);
  });

  it("stores a successful duplicate and preserves it on a later failure", async () => {
    const duplicate = {
      id: "duplicate-id",
      values: [],
    };
    requestMock
      .mockResolvedValueOnce({
        data: duplicate,
        ok: true,
      })
      .mockResolvedValueOnce(FAILURE);
    const store = useSpacesStore();

    await store.duplicate("source-id");
    await store.duplicate("source-id");

    expect(store.fullSpace).toBe(duplicate);
  });

  it("forwards create, full fetch, update, protection and remove requests", async () => {
    requestMock.mockResolvedValue({
      data: undefined,
      ok: true,
    });
    const store = useSpacesStore();
    const toCreate = [
      {
        tempId: "temp-id",
      } as SpaceDataToCreate,
    ];
    const options = {
      onError: "warning" as const,
    };

    await store.create(toCreate, options);
    await store.fetchFull("space-id", options);
    await store.update(
      "space-id",
      {
        name: "Updated",
      },
      options,
    );
    await store.updateDeletionProtection(
      "space-id",
      {
        enabled: false,
        password: "current-password",
      },
      options,
    );
    await store.remove("space-id", undefined, options);
    await store.remove(
      "protected-space-id",
      {
        password: "current-password",
      },
      options,
    );

    expect(requestMock.mock.calls).toEqual([
      [
        SPACES_ENDPOINTS.CREATE,
        {
          body: toCreate,
          method: "POST",
        },
        options,
      ],
      [
        SPACES_ENDPOINTS.GET_FULL("space-id"),
        undefined,
        options,
      ],
      [
        SPACES_ENDPOINTS.PATCH("space-id"),
        {
          body: {
            name: "Updated",
          },
          method: "PATCH",
        },
        options,
      ],
      [
        SPACES_ENDPOINTS.DELETION_PROTECTION("space-id"),
        {
          body: {
            enabled: false,
            password: "current-password",
          },
          method: "PATCH",
        },
        options,
      ],
      [
        SPACES_ENDPOINTS.DELETE("space-id"),
        {
          method: "DELETE",
        },
        options,
      ],
      [
        SPACES_ENDPOINTS.DELETE("protected-space-id"),
        {
          body: {
            password: "current-password",
          },
          method: "DELETE",
        },
        options,
      ],
    ]);
  });

  it("resets list and full space state", async () => {
    requestMock
      .mockResolvedValueOnce({
        data: [
          {
            id: "space-id",
            updatedAt: "2026-01-01T00:00:00.000Z",
          },
        ],
        ok: true,
      })
      .mockResolvedValueOnce({
        data: {
          id: "space-id",
        },
        ok: true,
      });
    const store = useSpacesStore();
    await store.fetch();
    useActiveSpaceStore().activeId = "space-id";
    await store.fetchFull("space-id");

    store.reset();

    expect(store.spaces).toEqual([]);
    expect(store.fullSpace).toBeNull();
  });
  it.each([
    true,
    false,
  ])("ignores a late response for an inactive space (ok=%s)", async (ok) => {
    let resolve: ((value: unknown) => void) | undefined;
    requestMock.mockImplementationOnce(
      () =>
        new Promise((done) => {
          resolve = done;
        }),
    );
    const store = useSpacesStore();
    const active = useActiveSpaceStore();
    active.activeId = "old-space";
    const pending = store.fetchFull("old-space");
    active.activeId = "new-space";
    resolve?.(
      ok
        ? {
            ok: true,
            data: {
              id: "old-space",
              values: [],
            },
          }
        : FAILURE,
    );
    expect((await pending).ok).toBe(ok);
    expect(store.fullSpace).toBeNull();
  });
});
