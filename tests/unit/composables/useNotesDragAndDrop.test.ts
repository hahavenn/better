import { beforeEach, describe, expect, it, vi } from "vitest";
import { computed, shallowRef, watch } from "vue";

import type { NoteBaseWithValues } from "~~/shared/types/workspaces/values/notes/index.js";

const { activeWorkspace, containerLoading, getUpdatesMock, notesStore } =
  vi.hoisted(() => ({
    activeWorkspace: {
      value: {
        id: "workspace-id",
      } as {
        id: string;
      } | null,
    },
    containerLoading: {
      track: vi.fn(async (operation: () => Promise<void>) => operation()),
    },
    getUpdatesMock: vi.fn(),
    notesStore: {
      update: vi.fn(),
    },
  }));

vi.mock("#imports", () => ({
  computed,
  shallowRef,
  watch,
}));

vi.mock("~~/shared/helpers/workspaces/values/notes/index.js", () => ({
  default: {
    getAfterIdUpdates: getUpdatesMock,
  },
}));

vi.mock("~~/app/stores/workspaces/values/notes/index.ts", () => ({
  default: () => notesStore,
}));

vi.mock("~~/app/composables/useActiveWorkspace.js", () => ({
  default: () => activeWorkspace,
}));

vi.mock("~~/app/composables/useContainerLoading.ts", () => ({
  default: () => containerLoading,
}));

import useNotesDragAndDrop from "~~/app/composables/useNotesDragAndDrop.js";

function note(id: string): NoteBaseWithValues {
  return {
    id,
  } as NoteBaseWithValues;
}

describe("useNotesDragAndDrop", () => {
  beforeEach(() => {
    activeWorkspace.value = {
      id: "workspace-id",
    };
    containerLoading.track.mockClear();
    getUpdatesMock.mockReset();
    notesStore.update.mockReset();
  });

  it("moves a note by keyboard, persists updates and refreshes", async () => {
    const notes = shallowRef([
      note("a"),
      note("b"),
      note("c"),
    ]);
    getUpdatesMock.mockReturnValue([
      {
        afterId: "b",
        noteId: "a",
      },
    ]);
    notesStore.update.mockResolvedValue({
      data: undefined,
      ok: true,
    });
    const refresh = vi.fn(async () => undefined);
    const drag = useNotesDragAndDrop({
      notes: computed(() => notes.value),
      notesListRef: shallowRef(null),
      refresh,
    });

    await drag.moveNote("a", "right");

    expect(getUpdatesMock).toHaveBeenCalledWith([
      note("b"),
      note("a"),
      note("c"),
    ]);
    expect(notesStore.update).toHaveBeenCalledWith("workspace-id", "a", {
      afterId: "b",
    });
    expect(refresh).toHaveBeenCalledTimes(1);
    expect(containerLoading.track).toHaveBeenCalledTimes(1);
    expect(drag.displayNotes.value).toEqual(notes.value);
  });

  it("stops the patch chain after a failure and refreshes server order", async () => {
    const notes = shallowRef([
      note("a"),
      note("b"),
      note("c"),
    ]);
    getUpdatesMock.mockReturnValue([
      {
        afterId: "b",
        noteId: "a",
      },
      {
        afterId: "a",
        noteId: "c",
      },
    ]);
    notesStore.update.mockResolvedValue({
      error: {
        code: 500,
        message: "failure",
      },
      ok: false,
    });
    const refresh = vi.fn(async () => undefined);
    const drag = useNotesDragAndDrop({
      notes: computed(() => notes.value),
      notesListRef: shallowRef(null),
      refresh,
    });

    await drag.moveNote("a", "right");

    expect(notesStore.update).toHaveBeenCalledTimes(1);
    expect(refresh).toHaveBeenCalledTimes(1);
    expect(drag.displayNotes.value).toEqual(notes.value);
  });

  it("does nothing when a keyboard move crosses a list boundary", async () => {
    const notes = shallowRef([
      note("a"),
      note("b"),
    ]);
    const refresh = vi.fn(async () => undefined);
    const drag = useNotesDragAndDrop({
      notes: computed(() => notes.value),
      notesListRef: shallowRef(null),
      refresh,
    });

    await drag.moveNote("a", "left");

    expect(getUpdatesMock).not.toHaveBeenCalled();
    expect(notesStore.update).not.toHaveBeenCalled();
    expect(refresh).not.toHaveBeenCalled();
  });
});
