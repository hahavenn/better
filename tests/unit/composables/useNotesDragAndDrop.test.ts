/**
 * Notes space tests.
 *
 * @module-tag space/notes
 */
import { createPinia, setActivePinia } from "pinia";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { computed, effectScope, onScopeDispose, shallowRef, watch } from "vue";

import type { NoteBaseWithItems } from "~~/shared/types/spaces/values/notes/index.js";

const { activeSpace, containerLoading, getUpdatesMock, notesStore } =
  vi.hoisted(() => ({
    activeSpace: {
      value: {
        id: "space-id",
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
  onScopeDispose,
  shallowRef,
  watch,
}));

vi.mock("~~/shared/helpers/spaces/values/notes/index.js", () => ({
  default: {
    getAfterIdUpdates: getUpdatesMock,
  },
}));

vi.mock("~~/app/stores/spaces/values/notes/index.ts", () => ({
  default: () => notesStore,
}));

vi.mock("~~/app/composables/useActiveSpace.js", () => ({
  default: () => activeSpace,
}));

vi.mock("~~/app/composables/useContainerLoading.ts", () => ({
  default: () => containerLoading,
}));

import useNotesUiStore from "~~/app/stores/spaces/values/notes/ui.js";

import useNotesDragAndDrop from "~~/app/composables/useNotesDragAndDrop.js";

function note(id: string): NoteBaseWithItems {
  return {
    id,
  } as NoteBaseWithItems;
}

describe("useNotesDragAndDrop", () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    useNotesUiStore().isNoteDragging = true;
    activeSpace.value = {
      id: "space-id",
    };
    containerLoading.track.mockClear();
    getUpdatesMock.mockReset();
    notesStore.update.mockReset();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("releases pending ownership on disposal and rejects late patch-chain completion", async () => {
    const scope = effectScope();
    let finish: ((value: { ok: true }) => void) | undefined;
    notesStore.update.mockReturnValue(
      new Promise((resolve) => {
        finish = resolve;
      }),
    );
    getUpdatesMock.mockReturnValue([
      {
        noteId: "a",
        afterId: "b",
      },
      {
        noteId: "c",
        afterId: "a",
      },
    ]);
    const refresh = vi.fn(async () => undefined);
    const drag = scope.run(() =>
      useNotesDragAndDrop({
        notes: computed(() => [
          note("a"),
          note("b"),
          note("c"),
        ]),
        notesListRef: shallowRef(null),
        refresh,
      }),
    );
    if (!drag) {
      throw new Error("Drag owner not created");
    }
    const operation = drag.moveNote("a", "right");
    expect(useNotesUiStore().isNoteReordering).toBe(true);
    expect(useNotesUiStore().stopDragging()).toBe(false);
    await drag.moveNote("c", "left");
    expect(notesStore.update).toHaveBeenCalledOnce();
    scope.stop();
    expect(useNotesUiStore().isNoteReordering).toBe(false);
    useNotesUiStore().isNoteReordering = true;
    finish?.({
      ok: true,
    });
    await operation;
    expect(notesStore.update).toHaveBeenCalledOnce();
    expect(refresh).not.toHaveBeenCalled();
    expect(useNotesUiStore().isNoteReordering).toBe(true);
    await drag.moveNote("a", "right");
    expect(notesStore.update).toHaveBeenCalledOnce();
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
    expect(notesStore.update).toHaveBeenCalledWith("space-id", "a", {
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

  it("moves down by the responsive CSS column count", async () => {
    const notes = shallowRef([
      note("a"),
      note("b"),
      note("c"),
    ]);
    getUpdatesMock.mockReturnValue([]);
    vi.stubGlobal("getComputedStyle", () => ({
      getPropertyValue: (property: string) =>
        property === "--notes-column-count" ? "2" : "",
    }));
    const drag = useNotesDragAndDrop({
      notes: computed(() => notes.value),
      notesListRef: shallowRef({} as HTMLElement),
      refresh: vi.fn(async () => undefined),
    });

    await drag.moveNote("a", "down");

    expect(getUpdatesMock).toHaveBeenCalledWith([
      note("b"),
      note("c"),
      note("a"),
    ]);
  });
});
