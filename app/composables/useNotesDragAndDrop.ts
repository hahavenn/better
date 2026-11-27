import { storeToRefs } from "pinia";
import {
  type ComputedRef,
  computed,
  onScopeDispose,
  type Ref,
  shallowRef,
  watch,
} from "#imports";

import type { NoteBaseWithItems } from "~~/shared/types/spaces/values/notes/index.js";

import NotesHelper from "~~/shared/helpers/spaces/values/notes/index.js";

import useNotesStore from "~/stores/spaces/values/notes/index.ts";
import useNotesUiStore from "~/stores/spaces/values/notes/ui.ts";

import useActiveSpace from "~/composables/useActiveSpace.js";
import useContainerLoading from "~/composables/useContainerLoading.ts";

type UseNotesDragAndDropOptions = {
  /**
   * Notes list element ref (the notes grid)
   *
   * @description
   * Used to resolve the actual grid column count from the rendered
   * `grid-template-columns` — the keyboard up/down moves shift by one grid
   * row, so the count must stay in sync with the CSS media queries
   */
  notesListRef: Ref<HTMLElement | null>;

  /**
   * Notes in display order (the server order, e.g. from `sortByAfterId`)
   */
  notes: ComputedRef<NoteBaseWithItems[]>;

  /**
   * Re-fetch the full space data and normalize the notes order
   */
  refresh: () => Promise<void>;
};

/**
 * Notes drag & drop and keyboard reordering
 *
 * @description
 * Owns the reordering mechanics of the notes list: native HTML5
 * drag-and-drop over the note cards and the `Alt` + arrows keyboard
 * alternative. The server `afterId` links remain the source of truth: a
 * drag only builds a local order override (a live preview — the dragged
 * card collapses and takes the target position, the rest shift), which is
 * persisted on drop by patching the diverging `afterId` links (see
 * `NotesHelper.getAfterIdUpdates`) and then refreshing the full space.
 * A failed PATCH rolls the preview back to the server order
 *
 * @param options - `notes` (server display order) and `refresh`, see the
 * options type
 *
 * @return Drag & drop state (`draggedNoteId`, `displayNotes` — the notes in
 * the preview order) and the drag event handlers for the handle button /
 * note card / notes list, plus `moveNote` — the `Alt` + arrows reorder
 * handler
 */
export default function (options: UseNotesDragAndDropOptions) {
  const { notesListRef, notes, refresh } = options;

  const notesStore = useNotesStore();
  const notesUiStore = useNotesUiStore();
  const {
    isNativeDragging,
    isNoteDragging,
    isNoteReordering: isPersisting,
  } = storeToRefs(notesUiStore);
  let generation = 0;
  let pendingGeneration: number | null = null;
  let disposed = false;
  const activeSpace = useActiveSpace();
  const containerLoading = useContainerLoading();

  /**
   * Id of the note currently being dragged
   */
  const draggedNoteId = shallowRef<NoteBaseWithItems["id"] | null>(null);

  /**
   * Local notes order during a drag / persist (ids in preview order)
   *
   * @description
   * `null` outside a drag — the notes are rendered in the server order.
   * During a drag it holds the live preview order; on drop it is kept
   * until the `afterId` patches and the refresh finish, so the list does
   * not flicker back to the (stale) server order mid-persist
   */
  const orderOverride = shallowRef<NoteBaseWithItems["id"][] | null>(null);

  /**
   * Ghost element of the dragged note card (its clone under the cursor)
   *
   * @description
   * The native drag image would be just the drag handle button
   * (`dragstart` fires on it) — instead a clone of the whole card is set
   * as the drag image via `setDragImage`. The ghost lives off-screen
   * (browsers snapshot it for the drag image; Firefox renders it live)
   * and is removed on drag end
   */
  let dragGhostEl: HTMLElement | null = null;

  /**
   * Notes in the current display order: the preview order during a drag /
   * persist, the server order otherwise
   */
  const displayNotes = computed<NoteBaseWithItems[]>(() => {
    const override = orderOverride.value;
    if (override === null) {
      return notes.value;
    }

    const notesById = new Map(
      notes.value.map((note) => [
        note.id,
        note,
      ]),
    );
    return override.flatMap((id) => {
      const note = notesById.get(id);
      return note
        ? [
            note,
          ]
        : [];
    });
  });

  /**
   * Drop the drag & drop state entirely
   */
  function __clearDragState() {
    isNativeDragging.value = false;
    draggedNoteId.value = null;
    orderOverride.value = null;
    __removeDragGhost();
  }

  /**
   * Resolve which side of the note card the cursor is over
   *
   * @param event - Drag event over the card
   * @param element - Card element under the cursor
   *
   * @return `"before"` when the cursor is over the left half, `"after"`
   * otherwise
   */
  function __dropPosition(
    event: DragEvent,
    element: HTMLElement,
  ): "before" | "after" {
    const rect = element.getBoundingClientRect();
    return event.clientX < rect.left + rect.width / 2 ? "before" : "after";
  }

  /**
   * Move the dragged note to the given side of the target note in the
   * preview order (a live reorder — the rest of the notes shift)
   *
   * @param targetId - Id of the note under the cursor
   * @param position - Side of the target note the drop would land on
   */
  function __applyPreview(
    targetId: NoteBaseWithItems["id"],
    position: "before" | "after",
  ) {
    const draggedId = draggedNoteId.value;
    if (draggedId === null) {
      return;
    }

    const currentIds = displayNotes.value.map((note) => note.id);
    if (!(currentIds.includes(targetId) && currentIds.includes(draggedId))) {
      return;
    }

    const nextIds = currentIds.filter((id) => id !== draggedId);
    const insertIndex =
      nextIds.indexOf(targetId) + (position === "after" ? 1 : 0);
    nextIds.splice(insertIndex, 0, draggedId);

    // No-op reorder — keep the current override untouched
    if (nextIds.every((id, index) => id === currentIds[index])) {
      return;
    }

    orderOverride.value = nextIds;
  }

  /**
   * Persist the current preview order as `afterId` links, then refresh
   *
   * @description
   * Only the notes whose `afterId` diverges from the preview order are
   * patched (see `NotesHelper.getAfterIdUpdates`), sequentially — a chain
   * is re-linked in order. The override is kept until the patches and the
   * refresh finish, so the list does not flicker back to the stale server
   * order. On a failed PATCH the chain is aborted and the override is
   * dropped right away — the refresh then restores the actual server order.
   *
   * The whole persist runs inside `containerLoading.track`, so the space
   * area shows the updating outline while the order is saved
   */
  async function __persistOrder() {
    const spaceId = activeSpace.value?.id;
    const operationGeneration = generation;
    draggedNoteId.value = null;
    isNativeDragging.value = false;
    __removeDragGhost();

    if (!spaceId || orderOverride.value === null) {
      orderOverride.value = null;
      return;
    }

    const updates = NotesHelper.getAfterIdUpdates(displayNotes.value);
    if (updates.length === 0) {
      orderOverride.value = null;
      return;
    }

    const isCurrent = () =>
      !disposed &&
      generation === operationGeneration &&
      activeSpace.value?.id === spaceId &&
      isNoteDragging.value;

    pendingGeneration = operationGeneration;
    isPersisting.value = true;
    try {
      await containerLoading.track(async () => {
        let failed = false;
        for (const { noteId, afterId } of updates) {
          if (!isCurrent()) {
            return;
          }
          // biome-ignore lint/performance/noAwaitInLoops: ordering links must be persisted sequentially
          const result = await notesStore.update(spaceId, noteId, {
            afterId,
          });
          if (!isCurrent()) {
            return;
          }
          if (!result.ok) {
            failed = true;
            break;
          }
        }

        if (isCurrent()) {
          if (failed) {
            orderOverride.value = null;
          }
          await refresh();
        }
      });
    } finally {
      if (pendingGeneration === operationGeneration) {
        pendingGeneration = null;
        isPersisting.value = false;
        orderOverride.value = null;
      }
    }
  }

  /**
   * Invalidate the old owner before releasing previews and pending UI.
   *
   * @description
   * Late requests may finish, but cannot patch further links or clear a newer
   * operation. The application request owner separately cancels session work.
   */
  function __release() {
    generation += 1;
    if (pendingGeneration !== null) {
      pendingGeneration = null;
      isPersisting.value = false;
    }
    __clearDragState();
  }

  watch(
    isNoteDragging,
    (enabled) => {
      if (!enabled) {
        __release();
      }
    },
    {
      flush: "sync",
    },
  );
  watch(() => activeSpace.value?.id, __release, {
    flush: "sync",
  });
  watch(
    () => notesUiStore.dragCancelRequest,
    () => {
      if (draggedNoteId.value !== null) {
        __clearDragState();
      }
    },
    {
      flush: "sync",
    },
  );
  onScopeDispose(() => {
    disposed = true;
    __release();
  });

  // The server order may change while an override is held (e.g. the
  // space switched mid-drag) — drop the override when it no longer
  // matches the actual notes, so `displayNotes` never goes stale
  watch(notes, (serverNotes) => {
    if (orderOverride.value === null || isPersisting.value) {
      return;
    }

    const serverIds = new Set(serverNotes.map((note) => note.id));
    const overrideValid =
      orderOverride.value.length === serverNotes.length &&
      orderOverride.value.every((id) => serverIds.has(id));

    if (!overrideValid) {
      __clearDragState();
    }
  });

  /**
   * Show a ghost of the dragged note card under the cursor
   *
   * @description
   * Clones the dragged card (resolved from the handle the drag started
   * on) and sets the clone as the drag image, so the user drags a ghost
   * of the whole note instead of the handle button alone. The clone's
   * `id`s are stripped (it must not duplicate the card's), the ghost is
   * parked off-screen and its width is fixed to the card's — the clone
   * leaves the grid track sizing behind. The `setDragImage` offsets keep
   * the ghost under the cursor in the same relative spot the card was
   * grabbed at
   *
   * @param event - Dragstart event on the handle button
   */
  function __setDragGhost(event: DragEvent) {
    const handleEl = event.currentTarget;
    if (!(handleEl instanceof HTMLElement)) {
      return;
    }
    const cardEl = handleEl.closest("li");
    if (!(cardEl instanceof HTMLElement) || event.dataTransfer === null) {
      return;
    }

    const rect = cardEl.getBoundingClientRect();
    const ghostEl = cardEl.cloneNode(true) as HTMLElement;

    ghostEl.setAttribute("aria-hidden", "true");
    ghostEl.removeAttribute("id");
    for (const el of ghostEl.querySelectorAll("[id]")) {
      el.removeAttribute("id");
    }

    ghostEl.style.position = "fixed";
    ghostEl.style.top = "-10000px";
    ghostEl.style.left = "0";
    ghostEl.style.width = `${rect.width}px`;
    ghostEl.style.pointerEvents = "none";

    document.body.append(ghostEl);
    dragGhostEl = ghostEl;

    event.dataTransfer.setDragImage(
      ghostEl,
      event.clientX - rect.left,
      event.clientY - rect.top,
    );
  }

  /**
   * Remove the drag ghost, if any
   */
  function __removeDragGhost() {
    dragGhostEl?.remove();
    dragGhostEl = null;
  }

  /**
   * Start dragging the note by its handle
   *
   * @param noteId - Id of the note being dragged
   * @param event - Dragstart event on the handle button
   */
  function onDragstart(noteId: NoteBaseWithItems["id"], event: DragEvent) {
    if (disposed || !isNoteDragging.value || isPersisting.value) {
      event.preventDefault();
      return;
    }
    __clearDragState();
    draggedNoteId.value = noteId;
    isNativeDragging.value = true;

    if (event.dataTransfer === null) {
      return;
    }
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData("text/plain", noteId);
    __setDragGhost(event);
  }

  /**
   * Move the dragged note to the card under the cursor (live preview)
   *
   * @param target - Note whose card is under the cursor
   * @param event - Dragover event on the note card
   */
  function onNoteDragover(target: NoteBaseWithItems, event: DragEvent) {
    if (draggedNoteId.value === null) {
      return;
    }
    event.preventDefault();

    if (event.dataTransfer !== null) {
      event.dataTransfer.dropEffect = "move";
    }

    // Hovering the collapsed dragged card itself — keep the current preview
    if (target.id === draggedNoteId.value) {
      return;
    }
    if (!(event.currentTarget instanceof HTMLElement)) {
      return;
    }

    __applyPreview(target.id, __dropPosition(event, event.currentTarget));
  }

  /**
   * Allow drops anywhere inside the notes list (grid gaps, the dragged
   * card itself)
   *
   * @param event - Dragover event on the notes list
   */
  function onListDragover(event: DragEvent) {
    if (draggedNoteId.value === null) {
      return;
    }
    event.preventDefault();

    if (event.dataTransfer !== null) {
      event.dataTransfer.dropEffect = "move";
    }
  }

  /**
   * Drop the dragged note inside the notes list
   *
   * @description
   * The preview order built by the card-level `dragover` handlers is
   * persisted as `afterId` links (see `__persistOrder`)
   *
   * @param event - Drop event on the notes list
   */
  async function onListDrop(event: DragEvent) {
    event.preventDefault();

    if (draggedNoteId.value === null || isPersisting.value) {
      return;
    }
    if (orderOverride.value === null) {
      __clearDragState();
      return;
    }

    await __persistOrder();
  }

  /**
   * Finish the drag (drop or cancel) — clear the drag & drop state
   *
   * @description
   * After a drop the persist owns the cleanup (the override is kept until
   * the patches and the refresh finish), so the state is cleared only
   * when no persist is running
   */
  function onDragend() {
    __removeDragGhost();

    if (isPersisting.value) {
      return;
    }

    __clearDragState();
  }

  /**
   * Column count of the rendered notes grid
   *
   * @description
   * Read from the list's `--notes-column-count` CSS source of truth, so the
   * count always matches the media queries without treating masonry's
   * temporary implicit tracks as real columns. Falls back to a single column
   * when the element is not rendered or the custom property is unavailable
   *
   * @return Number of grid columns (at least 1)
   */
  function __getGridColumnsCount(): number {
    const listEl = notesListRef.value;
    if (listEl === null) {
      return 1;
    }

    const value = globalThis
      .getComputedStyle(listEl)
      .getPropertyValue("--notes-column-count");
    const count = Number.parseInt(value, 10);
    return Number.isInteger(count) && count > 0 ? count : 1;
  }

  /**
   * Move the note with Alt + arrows (keyboard alternative to drag & drop)
   * and persist the new order
   *
   * @description
   * The display order is linear: items fill each logical row from left to
   * right, while masonry lets the rendered columns stack independently.
   * Left/right therefore move by one position and up/down by one logical
   * row (the actual column count). A move beyond the list boundaries is a
   * no-op
   *
   * @param noteId - Id of the note to move
   * @param direction - Direction of the move (`ArrowLeft` / `ArrowRight` /
   * `ArrowUp` / `ArrowDown` pressed with Alt)
   */
  async function moveNote(
    noteId: NoteBaseWithItems["id"],
    direction: "up" | "down" | "left" | "right",
  ) {
    if (disposed || !isNoteDragging.value || isPersisting.value) {
      return;
    }
    const offset =
      direction === "left"
        ? -1
        : direction === "right"
          ? 1
          : direction === "up"
            ? -__getGridColumnsCount()
            : __getGridColumnsCount();

    const currentIds = displayNotes.value.map((note) => note.id);
    const index = currentIds.indexOf(noteId);
    const targetIndex = index + offset;
    if (index === -1 || targetIndex < 0 || targetIndex >= currentIds.length) {
      return;
    }

    const nextIds = [
      ...currentIds,
    ];
    nextIds.splice(index, 1);
    nextIds.splice(targetIndex, 0, noteId);
    orderOverride.value = nextIds;

    await __persistOrder();
  }

  return {
    draggedNoteId,
    displayNotes,
    moveNote,
    onDragend,
    onDragstart,
    onNoteDragover,
    onListDragover,
    onListDrop,
  };
}
