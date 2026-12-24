import { nextTick, type Ref, shallowRef } from "#imports";

import type { SpaceOrderGroup } from "~/types/spaces/order.ts";
import type { SpaceBase } from "~~/shared/types/spaces/core";

import { spaceTabId } from "~/constants/spaces/domIds.js";

import useActiveSpaceStore from "~/stores/spaces/active.ts";
import useSpacesStore from "~/stores/spaces/index.ts";
import useSpacesOrderStore from "~/stores/spaces/order.ts";

type UseSpacesTabsDragAndDropOptions = {
  /**
   * Tablist element ref
   *
   * @description
   * Used to detect that the cursor is still inside the tablist when a drag
   * leaves a tab (the placeholder and the gaps between tabs are part of the
   * tablist, so the indicator must stay stable over them)
   */
  tablistRef: Ref<HTMLElement | null>;

  /**
   * Clear the hovered unpin control state
   *
   * @description
   * Called before a cross-group move: the unpin control is about to appear
   * or disappear on the moved tab
   */
  clearUnpinHover: () => void;
};

/**
 * Space tabs drag & drop and keyboard reordering
 *
 * @description
 * Owns the reordering mechanics of the space tabs: native HTML5
 * drag-and-drop over the tabs and the divider between the pinned and regular
 * groups, and the `Alt` + arrows keyboard alternative. Holds no state of its
 * own outside the per-call refs — the drop target is resolved from the
 * `dropIndicator` kept up to date by the tab-level `dragover` handlers.
 * Reordering within a group is local; a move across the groups pins/unpins
 * the space first (PATCH) and only on success moves the id in the local
 * order. The moved tab keeps the focus
 *
 * @param options - `tablistRef` and `clearUnpinHover`, see the options type
 *
 * @return Drag & drop state refs (`draggedSpaceId`, `dropIndicator`,
 * `dropOnDivider`), the drag event handlers for the tabs / tablist /
 * divider, and `onReorderKeydown` — the `Alt` + arrows reorder handler
 */
export default function (options: UseSpacesTabsDragAndDropOptions) {
  const { tablistRef, clearUnpinHover } = options;

  const spacesStore = useSpacesStore();
  const activeSpaceStore = useActiveSpaceStore();
  const orderStore = useSpacesOrderStore();

  /**
   * Id of the space currently being dragged
   */
  const draggedSpaceId = shallowRef<SpaceBase["id"] | null>(null);

  /**
   * Drop indicator: the tab under the cursor and the side of it the dragged
   * tab would be dropped to
   */
  const dropIndicator = shallowRef<{
    id: SpaceBase["id"];
    position: "before" | "after";
  } | null>(null);

  /**
   * Is the dragged tab currently over the divider (a cross-group drop target)
   */
  const dropOnDivider = shallowRef(false);

  /**
   * Clear the drag & drop state
   */
  function __clearDragState() {
    draggedSpaceId.value = null;
    dropIndicator.value = null;
    dropOnDivider.value = false;
  }

  /**
   * Resolve which side of the element the cursor is over
   *
   * @param event - Drag event over the element
   * @param element - Element under the cursor
   *
   * @return `"before"` when the cursor is over the left half, `"after"` otherwise
   */
  function __dropPosition(
    event: DragEvent,
    element: HTMLElement,
  ): "before" | "after" {
    const rect = element.getBoundingClientRect();
    return event.clientX < rect.left + rect.width / 2 ? "before" : "after";
  }

  /**
   * Focus the space tab after the current render tick
   *
   * @description
   * The tab may have just been moved to another position (or group), so the
   * focus is restored after the DOM is updated

   * @param spaceId - Id of the space whose tab to focus
   */
  async function __focusTab(spaceId: SpaceBase["id"]) {
    await nextTick(() => {
      document.getElementById(spaceTabId(spaceId))?.focus();
    });
  }

  /**
   * Move the active space within its group with Alt + arrows
   *
   * @description
   * Keyboard alternative to drag & drop: Alt + ArrowLeft/ArrowRight moves the
   * active tab one position within its group. At a group boundary the move
   * continues into the neighbor group with pinning/unpinning (the same
   * PATCH + `moveToGroup` flow as dropping onto the other group): a pinned
   * space crossing to the right is unpinned to the start of the regular
   * group, a regular one crossing to the left is pinned to the end of the
   * pinned group. The moved tab keeps the focus
   *
   * @param key - Alt + arrow key pressed on the tablist
   */
  async function onReorderKeydown(key: "ArrowLeft" | "ArrowRight") {
    const spaceId = activeSpaceStore.activeId;
    if (spaceId === null) {
      return;
    }

    const space = spacesStore.spaces.find((w) => w.id === spaceId);
    if (!space || space.archivedAt) {
      return;
    }

    const group: SpaceOrderGroup = space.baseSettings.pinned
      ? "pinned"
      : "regular";
    const groupIds = orderStore.order[group];
    const index = groupIds.indexOf(spaceId);
    if (index === -1) {
      return;
    }

    // Archived IDs retain their positions but cannot be keyboard targets.
    const hidden = new Set(spacesStore.archivedSpaces.map((item) => item.id));
    if (key === "ArrowRight") {
      const next = groupIds.findIndex((id, i) => i > index && !hidden.has(id));
      if (next !== -1) {
        // Use the insertion point after the visible neighbor before removal.
        orderStore.moveWithinGroup(spaceId, next + 1);
        await __focusTab(spaceId);
        return;
      }

      // Group boundary: unpin to the start of the regular group
      if (
        group === "pinned" &&
        (await __moveAcrossGroups(spaceId, "regular", 0))
      ) {
        await __focusTab(spaceId);
      }
      return;
    }

    const previous = groupIds.findLastIndex(
      (id, i) => i < index && !hidden.has(id),
    );
    if (previous !== -1) {
      // "Before the left neighbor"
      orderStore.moveWithinGroup(spaceId, previous);
      await __focusTab(spaceId);
      return;
    }

    // Group boundary: pin to the end of the pinned group
    if (
      group === "regular" &&
      (await __moveAcrossGroups(
        spaceId,
        "pinned",
        orderStore.order.pinned.length,
      ))
    ) {
      await __focusTab(spaceId);
    }
  }

  /**
   * Start dragging the space tab
   *
   * @param spaceId - Id of the space whose tab is being dragged
   * @param event - Dragstart event on the tab
   */
  function onDragstart(spaceId: SpaceBase["id"], event: DragEvent) {
    if (spacesStore.isArchive) {
      event.preventDefault();
      return;
    }

    draggedSpaceId.value = spaceId;

    if (event.dataTransfer === null) {
      return;
    }
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData("text/plain", spaceId);
  }

  /**
   * Show the drop indicator on the tab under the cursor
   *
   * @param target - Space whose tab is under the cursor
   * @param event - Dragover event on the tab
   */
  function onDragover(target: SpaceBase, event: DragEvent) {
    if (draggedSpaceId.value === null) {
      return;
    }
    event.preventDefault();

    if (event.dataTransfer !== null) {
      event.dataTransfer.dropEffect = "move";
    }

    dropOnDivider.value = false;
    if (!(event.currentTarget instanceof HTMLElement)) {
      return;
    }

    dropIndicator.value = {
      id: target.id,
      position: __dropPosition(event, event.currentTarget),
    };
  }

  /**
   * Hide the drop indicator when the cursor leaves the tab
   *
   * @description
   * The event also fires on transitions between the tab's children and onto
   * the placeholder inserted next to the tab — the indicator is dropped only
   * when the cursor really leaves the tablist (the placeholder is part of it,
   * so hovering it keeps the indicator stable)

   * @param spaceId - Id of the space whose tab the cursor left
   * @param event - Dragleave event on the tab
   */
  function onDragleave(spaceId: SpaceBase["id"], event: DragEvent) {
    if (dropIndicator.value?.id !== spaceId) {
      return;
    }

    if (
      event.relatedTarget instanceof Node &&
      tablistRef.value instanceof Node &&
      tablistRef.value.contains(event.relatedTarget)
    ) {
      return;
    }

    dropIndicator.value = null;
  }

  /**
   * Allow drops anywhere inside the tablist (gaps between tabs, placeholders)
   *
   * @description
   * Tab-level `dragover` handlers set the indicator on the tabs themselves;
   * this handler keeps the drops allowed over the tablist gaps and keeps the
   * last computed indicator valid while the cursor stays inside the tablist

   * @param event - Dragover event on the tablist
   */
  function onTablistDragover(event: DragEvent) {
    if (draggedSpaceId.value === null) {
      return;
    }
    event.preventDefault();

    if (event.dataTransfer !== null) {
      event.dataTransfer.dropEffect = "move";
    }
  }

  /**
   * Drop the dragged tab anywhere inside the tablist
   *
   * @description
   * The drop target is resolved from the `dropIndicator` (kept up to date by
   * the tab-level `dragover` handlers and stable over the placeholders and
   * gaps — they are part of the tablist). A drop within the dragged
   * space's own group only reorders it locally. A drop onto the other
   * group pins/unpins the space first (PATCH), and only on success the id
   * is moved to the target position — on PATCH failure nothing changes and
   * reconcile keeps the id in its old group
   *
   * @param event - Drop event on the tablist
   */
  async function onTablistDrop(event: DragEvent) {
    event.preventDefault();

    const draggedId = draggedSpaceId.value;
    const indicator = dropIndicator.value;
    __clearDragState();

    if (draggedId === null || indicator === null) {
      return;
    }

    const target = spacesStore.spaces.find((w) => w.id === indicator.id);
    if (!target) {
      return;
    }

    const targetGroup: SpaceOrderGroup = target.baseSettings.pinned
      ? "pinned"
      : "regular";
    const targetIndex =
      orderStore.order[targetGroup].indexOf(target.id) +
      (indicator.position === "after" ? 1 : 0);

    if (orderStore.groupOf(draggedId) === targetGroup) {
      orderStore.moveWithinGroup(draggedId, targetIndex);
      return;
    }

    await __moveAcrossGroups(draggedId, targetGroup, targetIndex);
  }

  /**
   * Drop the dragged tab onto the divider between the groups
   *
   * @description
   * Boundary semantics: a regular space is pinned to the end of the
   * pinned group, a pinned one is unpinned to the start of the regular group

   * @param event - Drop event on the divider
   */
  async function onDividerDrop(event: DragEvent) {
    event.preventDefault();

    const draggedId = draggedSpaceId.value;
    __clearDragState();
    if (draggedId === null) {
      return;
    }

    if (orderStore.groupOf(draggedId) === "pinned") {
      await __moveAcrossGroups(draggedId, "regular", 0);
      return;
    }

    await __moveAcrossGroups(
      draggedId,
      "pinned",
      orderStore.order.pinned.length,
    );
  }

  /**
   * Highlight the divider while the dragged tab is over it
   *
   * @param event - Dragover event on the divider
   */
  function onDividerDragover(event: DragEvent) {
    if (draggedSpaceId.value === null) {
      return;
    }
    event.preventDefault();

    if (event.dataTransfer !== null) {
      event.dataTransfer.dropEffect = "move";
    }

    dropIndicator.value = null;
    dropOnDivider.value = true;
  }

  /**
   * Remove the divider highlight when the cursor leaves it
   *
   * @param event - Dragleave event on the divider
   */
  function onDividerDragleave(event: DragEvent) {
    if (
      event.relatedTarget instanceof Node &&
      event.currentTarget instanceof Node &&
      event.currentTarget.contains(event.relatedTarget)
    ) {
      return;
    }

    dropOnDivider.value = false;
  }

  /**
   * Finish the drag (drop or cancel) — clear the drag & drop state
   */
  function onDragend() {
    __clearDragState();
  }

  /**
   * Move the space into the other group at the target position
   *
   * @description
   * The new `pinned` value is saved via the spaces PATCH endpoint first;
   * only on success the id is moved in the local order (so a failed PATCH
   * leaves the order untouched — reconcile would return the id to its old
   * group anyway). `fetch` then refreshes the list (reconcile keeps the id in
   * its new group and position); when the moved space is the active one,
   * `fetchFull` refreshes its full data too (it also carries the base
   * settings)
   *
   * @param spaceId - Id of the space to move
   * @param targetGroup - Group to move the space into
   * @param targetIndex - Target position index within the target group
   *
   * @return `true` when the move succeeded, `false` on PATCH failure
   */
  async function __moveAcrossGroups(
    spaceId: SpaceBase["id"],
    targetGroup: SpaceOrderGroup,
    targetIndex: number,
  ): Promise<boolean> {
    // The unpin control is about to appear or disappear — drop the hover state
    clearUnpinHover();

    const result = await spacesStore.update(spaceId, {
      baseSettings: {
        pinned: targetGroup === "pinned",
      },
    });
    if (!result.ok) {
      return false;
    }

    orderStore.moveToGroup(spaceId, targetGroup, targetIndex);

    await spacesStore.fetch(undefined, {
      onError: "warning",
    });
    if (activeSpaceStore.activeId === spaceId) {
      await spacesStore.fetchFull(spaceId, {
        onError: "warning",
      });
    }

    return true;
  }

  return {
    draggedSpaceId,
    dropIndicator,
    dropOnDivider,
    onDragend,
    onDragleave,
    onDragover,
    onDragstart,
    onDividerDragleave,
    onDividerDragover,
    onDividerDrop,
    onReorderKeydown,
    onTablistDragover,
    onTablistDrop,
  };
}
