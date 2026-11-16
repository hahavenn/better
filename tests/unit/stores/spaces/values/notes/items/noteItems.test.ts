/**
 * Notes space tests.
 *
 * @module-tag space/notes
 */
import { createPinia, setActivePinia } from "pinia";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { NoteItemDataToCreate } from "~~/shared/types/spaces/values/notes/items/noteItems.js";

import { NOTE_ITEMS_ENDPOINTS } from "~~/shared/constants/spaces/values/notes/items/endpoints.js";

const { requestMock } = vi.hoisted(() => ({
  requestMock: vi.fn(),
}));

vi.mock("~~/app/composables/useSafeFetch.ts", () => ({
  default: () => requestMock,
}));

import useNoteItemsStore from "~~/app/stores/spaces/values/notes/items/noteItems.js";

describe("note items store", () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    requestMock.mockReset();
    requestMock.mockResolvedValue({
      data: undefined,
      ok: true,
    });
  });

  it("forwards single and bulk note item requests", async () => {
    const store = useNoteItemsStore();
    const toCreate = [
      {
        tempId: "temp-id",
      } as NoteItemDataToCreate,
    ];
    const options = {
      onError: "warning" as const,
    };

    await store.create("space-id", "note-id", toCreate, options);
    await store.update(
      "space-id",
      "note-id",
      "item-id",
      {
        value: "Updated",
      },
      options,
    );
    await store.duplicate("space-id", "note-id", "item-id", options);
    await store.copy(
      "space-id",
      "note-id",
      "item-id",
      {
        targetSpaceId: "target-space-id",
        targetNoteId: "target-note-id",
      },
      options,
    );
    await store.move(
      "space-id",
      "note-id",
      "item-id",
      {
        targetSpaceId: "target-space-id",
        targetNoteId: "target-note-id",
      },
      options,
    );
    await store.remove("space-id", "note-id", "item-id", options);
    await store.copyMany(
      "space-id",
      "note-id",
      {
        noteItemIds: [
          "item-id",
        ],
        targetNoteId: "target-note-id",
        targetSpaceId: "target-space-id",
      },
      options,
    );
    await store.moveMany(
      "space-id",
      "note-id",
      {
        noteItemIds: [
          "item-id",
        ],
        targetNoteId: "target-note-id",
        targetSpaceId: "target-space-id",
      },
      options,
    );
    await store.duplicateMany(
      "space-id",
      "note-id",
      [
        "item-id",
      ],
      options,
    );
    await store.removeMany(
      "space-id",
      "note-id",
      [
        "item-id",
      ],
      options,
    );

    expect(requestMock.mock.calls).toEqual([
      [
        NOTE_ITEMS_ENDPOINTS.CREATE("space-id", "note-id"),
        {
          body: toCreate,
          method: "POST",
        },
        options,
      ],
      [
        NOTE_ITEMS_ENDPOINTS.PATCH("space-id", "note-id", "item-id"),
        {
          body: {
            value: "Updated",
          },
          method: "PATCH",
        },
        options,
      ],
      [
        NOTE_ITEMS_ENDPOINTS.DUPLICATE("space-id", "note-id", "item-id"),
        {
          method: "POST",
        },
        options,
      ],
      [
        NOTE_ITEMS_ENDPOINTS.COPY("space-id", "note-id", "item-id"),
        {
          body: {
            targetSpaceId: "target-space-id",
            targetNoteId: "target-note-id",
          },
          method: "POST",
        },
        options,
      ],
      [
        NOTE_ITEMS_ENDPOINTS.MOVE("space-id", "note-id", "item-id"),
        {
          body: {
            targetSpaceId: "target-space-id",
            targetNoteId: "target-note-id",
          },
          method: "POST",
        },
        options,
      ],
      [
        NOTE_ITEMS_ENDPOINTS.DELETE("space-id", "note-id", "item-id"),
        {
          method: "DELETE",
        },
        options,
      ],
      [
        NOTE_ITEMS_ENDPOINTS.COPY_MANY("space-id", "note-id"),
        {
          body: {
            noteItemIds: [
              "item-id",
            ],
            targetNoteId: "target-note-id",
            targetSpaceId: "target-space-id",
          },
          method: "POST",
        },
        options,
      ],
      [
        NOTE_ITEMS_ENDPOINTS.MOVE_MANY("space-id", "note-id"),
        {
          body: {
            noteItemIds: [
              "item-id",
            ],
            targetNoteId: "target-note-id",
            targetSpaceId: "target-space-id",
          },
          method: "POST",
        },
        options,
      ],
      [
        NOTE_ITEMS_ENDPOINTS.DUPLICATE_MANY("space-id", "note-id"),
        {
          body: [
            "item-id",
          ],
          method: "POST",
        },
        options,
      ],
      [
        NOTE_ITEMS_ENDPOINTS.DELETE_MANY("space-id", "note-id"),
        {
          body: [
            "item-id",
          ],
          method: "DELETE",
        },
        options,
      ],
    ]);
  });

  it("passes through a request failure", async () => {
    const failure = {
      error: {
        code: 404,
        message: "missing",
      },
      ok: false,
    } as const;
    requestMock.mockResolvedValue(failure);

    await expect(
      useNoteItemsStore().remove("space-id", "note-id", "item-id"),
    ).resolves.toBe(failure);
  });
});
