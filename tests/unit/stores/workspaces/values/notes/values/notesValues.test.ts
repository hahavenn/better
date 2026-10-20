import { createPinia, setActivePinia } from "pinia";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { NoteValueDataToCreate } from "~~/shared/types/workspaces/values/notes/values/notesValues.js";

import { NOTES_VALUES_ENDPOINTS } from "~~/shared/constants/workspaces/values/notes/values/endpoints.js";

const { requestMock } = vi.hoisted(() => ({
  requestMock: vi.fn(),
}));

vi.mock("~~/app/composables/useSafeFetch.ts", () => ({
  default: () => requestMock,
}));

import useNotesValuesStore from "~~/app/stores/workspaces/values/notes/values/notesValues.js";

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

    await store.create("workspace-id", "note-id", toCreate, options);
    await store.update(
      "workspace-id",
      "note-id",
      "value-id",
      {
        value: "Updated",
      },
      options,
    );
    await store.duplicate("workspace-id", "note-id", "value-id", options);
    await store.copy(
      "workspace-id",
      "note-id",
      "value-id",
      {
        targetWorkspaceId: "target-workspace-id",
        targetNoteId: "target-note-id",
      },
      options,
    );
    await store.move(
      "workspace-id",
      "note-id",
      "value-id",
      {
        targetWorkspaceId: "target-workspace-id",
        targetNoteId: "target-note-id",
      },
      options,
    );
    await store.remove("workspace-id", "note-id", "value-id", options);

    expect(requestMock.mock.calls).toEqual([
      [
        NOTES_VALUES_ENDPOINTS.CREATE("workspace-id", "note-id"),
        {
          body: toCreate,
          method: "POST",
        },
        options,
      ],
      [
        NOTES_VALUES_ENDPOINTS.PATCH("workspace-id", "note-id", "value-id"),
        {
          body: {
            value: "Updated",
          },
          method: "PATCH",
        },
        options,
      ],
      [
        NOTES_VALUES_ENDPOINTS.DUPLICATE("workspace-id", "note-id", "value-id"),
        {
          method: "POST",
        },
        options,
      ],
      [
        NOTES_VALUES_ENDPOINTS.COPY("workspace-id", "note-id", "value-id"),
        {
          body: {
            targetWorkspaceId: "target-workspace-id",
            targetNoteId: "target-note-id",
          },
          method: "POST",
        },
        options,
      ],
      [
        NOTES_VALUES_ENDPOINTS.MOVE("workspace-id", "note-id", "value-id"),
        {
          body: {
            targetWorkspaceId: "target-workspace-id",
            targetNoteId: "target-note-id",
          },
          method: "POST",
        },
        options,
      ],
      [
        NOTES_VALUES_ENDPOINTS.DELETE("workspace-id", "note-id", "value-id"),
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
      useNotesValuesStore().remove("workspace-id", "note-id", "value-id"),
    ).resolves.toBe(failure);
  });
});
