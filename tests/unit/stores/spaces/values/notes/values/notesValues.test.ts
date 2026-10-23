import { createPinia, setActivePinia } from "pinia";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { NoteValueDataToCreate } from "~~/shared/types/spaces/values/notes/values/notesValues.js";

import { NOTES_VALUES_ENDPOINTS } from "~~/shared/constants/spaces/values/notes/values/endpoints.js";

const { requestMock } = vi.hoisted(() => ({
  requestMock: vi.fn(),
}));

vi.mock("~~/app/composables/useSafeFetch.ts", () => ({
  default: () => requestMock,
}));

import useNotesValuesStore from "~~/app/stores/spaces/values/notes/values/notesValues.js";

describe("notes values store", () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    requestMock.mockReset();
    requestMock.mockResolvedValue({
      data: undefined,
      ok: true,
    });
  });

  it("forwards create, update, duplicate, copy, move and remove requests", async () => {
    const store = useNotesValuesStore();
    const toCreate = [
      {
        tempId: "temp-id",
      } as NoteValueDataToCreate,
    ];
    const options = {
      onError: "warning" as const,
    };

    await store.create("space-id", "note-id", toCreate, options);
    await store.update(
      "space-id",
      "note-id",
      "value-id",
      {
        value: "Updated",
      },
      options,
    );
    await store.duplicate("space-id", "note-id", "value-id", options);
    await store.copy(
      "space-id",
      "note-id",
      "value-id",
      {
        targetSpaceId: "target-space-id",
        targetNoteId: "target-note-id",
      },
      options,
    );
    await store.move(
      "space-id",
      "note-id",
      "value-id",
      {
        targetSpaceId: "target-space-id",
        targetNoteId: "target-note-id",
      },
      options,
    );
    await store.remove("space-id", "note-id", "value-id", options);

    expect(requestMock.mock.calls).toEqual([
      [
        NOTES_VALUES_ENDPOINTS.CREATE("space-id", "note-id"),
        {
          body: toCreate,
          method: "POST",
        },
        options,
      ],
      [
        NOTES_VALUES_ENDPOINTS.PATCH("space-id", "note-id", "value-id"),
        {
          body: {
            value: "Updated",
          },
          method: "PATCH",
        },
        options,
      ],
      [
        NOTES_VALUES_ENDPOINTS.DUPLICATE("space-id", "note-id", "value-id"),
        {
          method: "POST",
        },
        options,
      ],
      [
        NOTES_VALUES_ENDPOINTS.COPY("space-id", "note-id", "value-id"),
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
        NOTES_VALUES_ENDPOINTS.MOVE("space-id", "note-id", "value-id"),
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
        NOTES_VALUES_ENDPOINTS.DELETE("space-id", "note-id", "value-id"),
        {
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
      useNotesValuesStore().remove("space-id", "note-id", "value-id"),
    ).resolves.toBe(failure);
  });
});
