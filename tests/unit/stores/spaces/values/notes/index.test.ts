/**
 * Notes space tests.
 *
 * @module-tag space/notes
 */
import { createPinia, setActivePinia } from "pinia";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { NoteDataToCreate } from "~~/shared/types/spaces/values/notes/index.js";

import { NOTES_ENDPOINTS } from "~~/shared/constants/spaces/values/notes/endpoints.js";

const { requestMock } = vi.hoisted(() => ({
  requestMock: vi.fn(),
}));

vi.mock("~~/app/composables/useSafeFetch.ts", () => ({
  default: () => requestMock,
}));

import useNotesStore from "~~/app/stores/spaces/values/notes/index.js";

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

    await store.copy("space-id", "note-id", "target-space-id", options);
    await store.copyMany(
      "space-id",
      [
        "first-note-id",
        "second-note-id",
      ],
      "target-space-id",
      options,
    );
    await store.create("space-id", toCreate, options);
    await store.update(
      "space-id",
      "note-id",
      {
        name: "Updated",
      },
      options,
    );
    await store.duplicate("space-id", "note-id", options);
    await store.duplicateMany(
      "space-id",
      [
        "first-note-id",
        "second-note-id",
      ],
      options,
    );
    await store.move("space-id", "note-id", "target-space-id", options);
    await store.moveMany(
      "space-id",
      [
        "first-note-id",
        "second-note-id",
      ],
      "target-space-id",
      options,
    );
    await store.remove("space-id", "note-id", options);
    await store.removeAll("space-id", options);
    await store.removeMany(
      "space-id",
      [
        "first-note-id",
        "second-note-id",
      ],
      options,
    );
    await store.setChecklistMany(
      "space-id",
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
        NOTES_ENDPOINTS.COPY("space-id", "note-id"),
        {
          body: {
            targetSpaceId: "target-space-id",
          },
          method: "POST",
        },
        options,
      ],
      [
        NOTES_ENDPOINTS.COPY_MANY("space-id"),
        {
          body: {
            noteIds: [
              "first-note-id",
              "second-note-id",
            ],
            targetSpaceId: "target-space-id",
          },
          method: "POST",
        },
        options,
      ],
      [
        NOTES_ENDPOINTS.CREATE("space-id"),
        {
          body: toCreate,
          method: "POST",
        },
        options,
      ],
      [
        NOTES_ENDPOINTS.PATCH("space-id", "note-id"),
        {
          body: {
            name: "Updated",
          },
          method: "PATCH",
        },
        options,
      ],
      [
        NOTES_ENDPOINTS.DUPLICATE("space-id", "note-id"),
        {
          method: "POST",
        },
        options,
      ],
      [
        NOTES_ENDPOINTS.DUPLICATE_MANY("space-id"),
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
        NOTES_ENDPOINTS.MOVE("space-id", "note-id"),
        {
          body: {
            targetSpaceId: "target-space-id",
          },
          method: "POST",
        },
        options,
      ],
      [
        NOTES_ENDPOINTS.MOVE_MANY("space-id"),
        {
          body: {
            noteIds: [
              "first-note-id",
              "second-note-id",
            ],
            targetSpaceId: "target-space-id",
          },
          method: "POST",
        },
        options,
      ],
      [
        NOTES_ENDPOINTS.DELETE("space-id", "note-id"),
        {
          method: "DELETE",
        },
        options,
      ],
      [
        NOTES_ENDPOINTS.DELETE_ALL("space-id"),
        {
          method: "DELETE",
        },
        options,
      ],
      [
        NOTES_ENDPOINTS.DELETE_MANY("space-id"),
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
        NOTES_ENDPOINTS.SET_CHECKLIST_MANY("space-id"),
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

    await expect(useNotesStore().removeAll("space-id")).resolves.toBe(failure);
  });
});
