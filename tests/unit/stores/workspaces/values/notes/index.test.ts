import { createPinia, setActivePinia } from "pinia";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { NoteDataToCreate } from "~~/shared/types/workspaces/values/notes/index.js";

import { NOTES_ENDPOINTS } from "~~/shared/constants/workspaces/values/notes/endpoints.js";

const { requestMock } = vi.hoisted(() => ({
  requestMock: vi.fn(),
}));

vi.mock("~~/app/composables/useSafeFetch.ts", () => ({
  default: () => requestMock,
}));

import useNotesStore from "~~/app/stores/workspaces/values/notes/index.js";

describe("notes store", () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    requestMock.mockReset();
    requestMock.mockResolvedValue({
      data: undefined,
      ok: true,
    });
  });

  it("forwards copy, create, update, duplicate, move and remove requests", async () => {
    const store = useNotesStore();
    const toCreate = [
      {
        tempId: "temp-id",
      } as NoteDataToCreate,
    ];
    const options = {
      onError: "silent" as const,
    };

    await store.copy("workspace-id", "note-id", "target-workspace-id", options);
    await store.copyMany(
      "workspace-id",
      [
        "first-note-id",
        "second-note-id",
      ],
      "target-workspace-id",
      options,
    );
    await store.create("workspace-id", toCreate, options);
    await store.update(
      "workspace-id",
      "note-id",
      {
        name: "Updated",
      },
      options,
    );
    await store.duplicate("workspace-id", "note-id", options);
    await store.duplicateMany(
      "workspace-id",
      [
        "first-note-id",
        "second-note-id",
      ],
      options,
    );
    await store.move("workspace-id", "note-id", "target-workspace-id", options);
    await store.moveMany(
      "workspace-id",
      [
        "first-note-id",
        "second-note-id",
      ],
      "target-workspace-id",
      options,
    );
    await store.remove("workspace-id", "note-id", options);
    await store.removeMany(
      "workspace-id",
      [
        "first-note-id",
        "second-note-id",
      ],
      options,
    );
    await store.setChecklistMany(
      "workspace-id",
      [
        {
          enabled: true,
          id: "first-note-id",
        },
        {
          enabled: false,
          id: "second-note-id",
        },
      ],
      options,
    );

    expect(requestMock.mock.calls).toEqual([
      [
        NOTES_ENDPOINTS.COPY("workspace-id", "note-id"),
        {
          body: {
            targetWorkspaceId: "target-workspace-id",
          },
          method: "POST",
        },
        options,
      ],
      [
        NOTES_ENDPOINTS.COPY_MANY("workspace-id"),
        {
          body: {
            noteIds: [
              "first-note-id",
              "second-note-id",
            ],
            targetWorkspaceId: "target-workspace-id",
          },
          method: "POST",
        },
        options,
      ],
      [
        NOTES_ENDPOINTS.CREATE("workspace-id"),
        {
          body: toCreate,
          method: "POST",
        },
        options,
      ],
      [
        NOTES_ENDPOINTS.PATCH("workspace-id", "note-id"),
        {
          body: {
            name: "Updated",
          },
          method: "PATCH",
        },
        options,
      ],
      [
        NOTES_ENDPOINTS.DUPLICATE("workspace-id", "note-id"),
        {
          method: "POST",
        },
        options,
      ],
      [
        NOTES_ENDPOINTS.DUPLICATE_MANY("workspace-id"),
        {
          body: [
            "first-note-id",
            "second-note-id",
          ],
          method: "POST",
        },
        options,
      ],
      [
        NOTES_ENDPOINTS.MOVE("workspace-id", "note-id"),
        {
          body: {
            targetWorkspaceId: "target-workspace-id",
          },
          method: "POST",
        },
        options,
      ],
      [
        NOTES_ENDPOINTS.MOVE_MANY("workspace-id"),
        {
          body: {
            noteIds: [
              "first-note-id",
              "second-note-id",
            ],
            targetWorkspaceId: "target-workspace-id",
          },
          method: "POST",
        },
        options,
      ],
      [
        NOTES_ENDPOINTS.DELETE("workspace-id", "note-id"),
        {
          method: "DELETE",
        },
        options,
      ],
      [
        NOTES_ENDPOINTS.DELETE_MANY("workspace-id"),
        {
          body: [
            "first-note-id",
            "second-note-id",
          ],
          method: "DELETE",
        },
        options,
      ],
      [
        NOTES_ENDPOINTS.SET_CHECKLIST_MANY("workspace-id"),
        {
          body: [
            {
              enabled: true,
              id: "first-note-id",
            },
            {
              enabled: false,
              id: "second-note-id",
            },
          ],
          method: "PATCH",
        },
        options,
      ],
    ]);
  });

  it("passes through a request failure", async () => {
    const failure = {
      error: {
        code: 500,
        message: "failure",
      },
      ok: false,
    } as const;
    requestMock.mockResolvedValue(failure);

    await expect(
      useNotesStore().remove("workspace-id", "note-id"),
    ).resolves.toBe(failure);
  });
});
