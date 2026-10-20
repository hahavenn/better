import { createPinia, setActivePinia } from "pinia";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { computed, shallowRef } from "vue";

import type { WorkspaceDataToCreate } from "~~/shared/types/workspaces/core.js";

import { WORKSPACES_ENDPOINTS } from "~~/shared/constants/workspaces/endpoints.js";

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

import useActiveWorkspaceStore from "~~/app/stores/workspaces/active.js";
import useWorkspacesStore from "~~/app/stores/workspaces/index.js";

const FAILURE = {
  error: {
    code: 500,
    message: "failure",
  },
  ok: false,
} as const;

describe("workspaces store", () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    requestMock.mockReset();
  });

  it("fetches workspaces with filters and activates the latest updated one", async () => {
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
    const store = useWorkspacesStore();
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
      WORKSPACES_ENDPOINTS.GET,
      {
        query: {
          type: "notes",
        },
      },
      options,
    );
    expect(store.workspaces).toEqual([
      older,
      newer,
    ]);
    expect(useActiveWorkspaceStore().activeId).toBe("newer");
  });

  it("does not replace workspaces or active id when fetching fails", async () => {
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
    const store = useWorkspacesStore();
    await store.fetch();

    await store.fetch();

    expect(store.workspaces).toHaveLength(1);
    expect(useActiveWorkspaceStore().activeId).toBe("existing");
  });

  it("preserves an active workspace that remains in a refreshed list", async () => {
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
    const store = useWorkspacesStore();
    useActiveWorkspaceStore().setActive("active");

    await store.fetch();

    expect(useActiveWorkspaceStore().activeId).toBe("active");
  });

  it("stores full workspace on success and clears it on failure", async () => {
    const fullWorkspace = {
      id: "workspace-id",
      values: [],
    };
    requestMock
      .mockResolvedValueOnce({
        data: fullWorkspace,
        ok: true,
      })
      .mockResolvedValueOnce(FAILURE);
    const store = useWorkspacesStore();

    await store.fetchFull("workspace-id");
    expect(store.fullWorkspace).toBe(fullWorkspace);

    await store.fetchFull("workspace-id");
    expect(store.fullWorkspace).toBeNull();
  });

  it("returns another full workspace without replacing the rendered one", async () => {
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
    const store = useWorkspacesStore();

    await store.fetchFull("rendered-id");
    const result = await store.getFull("another-id");

    expect(result).toEqual({
      data: another,
      ok: true,
    });
    expect(store.fullWorkspace).toBe(rendered);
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
    const store = useWorkspacesStore();

    await store.duplicate("source-id");
    await store.duplicate("source-id");

    expect(store.fullWorkspace).toBe(duplicate);
  });

  it("forwards create, full fetch, update and remove requests", async () => {
    requestMock.mockResolvedValue({
      data: undefined,
      ok: true,
    });
    const store = useWorkspacesStore();
    const toCreate = [
      {
        tempId: "temp-id",
      } as WorkspaceDataToCreate,
    ];
    const options = {
      onError: "warning" as const,
    };

    await store.create(toCreate, options);
    await store.fetchFull("workspace-id", options);
    await store.update(
      "workspace-id",
      {
        name: "Updated",
      },
      options,
    );
    await store.remove("workspace-id", options);

    expect(requestMock.mock.calls).toEqual([
      [
        WORKSPACES_ENDPOINTS.CREATE,
        {
          body: toCreate,
          method: "POST",
        },
        options,
      ],
      [
        WORKSPACES_ENDPOINTS.GET_FULL("workspace-id"),
        undefined,
        options,
      ],
      [
        WORKSPACES_ENDPOINTS.PATCH("workspace-id"),
        {
          body: {
            name: "Updated",
          },
          method: "PATCH",
        },
        options,
      ],
      [
        WORKSPACES_ENDPOINTS.DELETE("workspace-id"),
        {
          method: "DELETE",
        },
        options,
      ],
    ]);
  });

  it("resets list and full workspace state", async () => {
    requestMock
      .mockResolvedValueOnce({
        data: [
          {
            id: "workspace-id",
            updatedAt: "2026-01-01T00:00:00.000Z",
          },
        ],
        ok: true,
      })
      .mockResolvedValueOnce({
        data: {
          id: "workspace-id",
        },
        ok: true,
      });
    const store = useWorkspacesStore();
    await store.fetch();
    await store.fetchFull("workspace-id");

    store.reset();

    expect(store.workspaces).toEqual([]);
    expect(store.fullWorkspace).toBeNull();
  });
});
