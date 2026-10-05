import { nextTick, type Ref, shallowRef } from "#imports";

import type { WorkspaceOrderGroup } from "~/types/workspaces/order.ts";
import type { WorkspaceBase } from "~~/shared/types/workspaces/core.ts";

import { workspaceTabId } from "~/constants/workspaces/domIds.js";

import useActiveWorkspaceStore from "~/stores/workspaces/active.ts";
import useWorkspacesStore from "~/stores/workspaces/index.ts";
import useWorkspacesOrderStore from "~/stores/workspaces/order.ts";

type UseWorkspacesTabsDragAndDropOptions = {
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
 * Workspace tabs drag & drop and keyboard reordering
 *
 * @description
 * Owns the reordering mechanics of the workspace tabs: native HTML5
 * drag-and-drop over the tabs and the divider between the pinned and regular
 * groups, and the `Alt` + arrows keyboard alternative. Holds no state of its
 * own outside the per-call refs — the drop target is resolved from the
 * `dropIndicator` kept up to date by the tab-level `dragover` handlers.
 * Reordering within a group is local; a move across the groups pins/unpins
 * the workspace first (PATCH) and only on success moves the id in the local
 * order. The moved tab keeps the focus
 *
 * @param options - `tablistRef` and `clearUnpinHover`, see the options type
 *
 * @return Drag & drop state refs (`draggedWorkspaceId`, `dropIndicator`,
 * `dropOnDivider`), the drag event handlers for the tabs / tablist /
 * divider, and `onReorderKeydown` — the `Alt` + arrows reorder handler
 */
export default function (options: UseWorkspacesTabsDragAndDropOptions) {
  const { tablistRef, clearUnpinHover } = options;

  const workspacesStore = useWorkspacesStore();
  const activeWorkspaceStore = useActiveWorkspaceStore();
  const orderStore = useWorkspacesOrderStore();

  /**
   * Id of the workspace currently being dragged
   */
  const draggedWorkspaceId = shallowRef<WorkspaceBase["id"] | null>(null);

  /**
   * Drop indicator: the tab under the cursor and the side of it the dragged
   * tab would be dropped to
   */
  const dropIndicator = shallowRef<{
    id: WorkspaceBase["id"];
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
    draggedWorkspaceId.value = null;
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
   * Focus the workspace tab after the current render tick
   *
   * @description
   * The tab may have just been moved to another position (or group), so the
   * focus is restored after the DOM is updated

   * @param workspaceId - Id of the workspace whose tab to focus
   */
  async function __focusTab(workspaceId: WorkspaceBase["id"]) {
    await nextTick(() => {
      document.getElementById(workspaceTabId(workspaceId))?.focus();
    });
  }

  /**
   * Move the active workspace within its group with Alt + arrows
   *
   * @description
   * Keyboard alternative to drag & drop: Alt + ArrowLeft/ArrowRight moves the
   * active tab one position within its group. At a group boundary the move
   * continues into the neighbor group with pinning/unpinning (the same
   * PATCH + `moveToGroup` flow as dropping onto the other group): a pinned
   * workspace crossing to the right is unpinned to the start of the regular
   * group, a regular one crossing to the left is pinned to the end of the
   * pinned group. The moved tab keeps the focus
   *
   * @param key - Alt + arrow key pressed on the tablist
   */
  async function onReorderKeydown(key: "ArrowLeft" | "ArrowRight") {
    const workspaceId = activeWorkspaceStore.activeId;
    if (workspaceId === null) {
      return;
    }

    const workspace = workspacesStore.workspaces.find(
      (w) => w.id === workspaceId,
    );
    if (!workspace) {
      return;
    }

    const group: WorkspaceOrderGroup = workspace.baseSettings.pinned
      ? "pinned"
      : "regular";
    const groupIds = orderStore.order[group];
    const index = groupIds.indexOf(workspaceId);
    if (index === -1) {
      return;
    }

    if (key === "ArrowRight") {
      if (index < groupIds.length - 1) {
        // "After the right neighbor": +1 for the neighbor, +1 for the position
        // after it (the group id list index shifts back by one on removal)
        orderStore.moveWithinGroup(workspaceId, index + 2);
        await __focusTab(workspaceId);
        return;
      }

      // Group boundary: unpin to the start of the regular group
      if (
        group === "pinned" &&
        (await __moveAcrossGroups(workspaceId, "regular", 0))
      ) {
        await __focusTab(workspaceId);
      }
      return;
    }

    if (index > 0) {
      // "Before the left neighbor"
      orderStore.moveWithinGroup(workspaceId, index - 1);
      await __focusTab(workspaceId);
      return;
    }

    // Group boundary: pin to the end of the pinned group
    if (
      group === "regular" &&
      (await __moveAcrossGroups(
        workspaceId,
        "pinned",
        orderStore.order.pinned.length,
      ))
    ) {
      await __focusTab(workspaceId);
    }
  }

  /**
   * Start dragging the workspace tab
   *
   * @param workspaceId - Id of the workspace whose tab is being dragged
   * @param event - Dragstart event on the tab
   */
  function onDragstart(workspaceId: WorkspaceBase["id"], event: DragEvent) {
    draggedWorkspaceId.value = workspaceId;

    if (event.dataTransfer === null) {
      return;
    }
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData("text/plain", workspaceId);
  }

  /**
   * Show the drop indicator on the tab under the cursor
   *
   * @param target - Workspace whose tab is under the cursor
   * @param event - Dragover event on the tab
   */
  function onDragover(target: WorkspaceBase, event: DragEvent) {
    if (draggedWorkspaceId.value === null) {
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

   * @param workspaceId - Id of the workspace whose tab the cursor left
   * @param event - Dragleave event on the tab
   */
  function onDragleave(workspaceId: WorkspaceBase["id"], event: DragEvent) {
    if (dropIndicator.value?.id !== workspaceId) {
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
    if (draggedWorkspaceId.value === null) {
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
   * workspace's own group only reorders it locally. A drop onto the other
   * group pins/unpins the workspace first (PATCH), and only on success the id
   * is moved to the target position — on PATCH failure nothing changes and
   * reconcile keeps the id in its old group
   *
   * @param event - Drop event on the tablist
   */
  async function onTablistDrop(event: DragEvent) {
    event.preventDefault();

    const draggedId = draggedWorkspaceId.value;
    const indicator = dropIndicator.value;
    __clearDragState();

    if (draggedId === null || indicator === null) {
      return;
    }

    const target = workspacesStore.workspaces.find(
      (w) => w.id === indicator.id,
    );
    if (!target) {
      return;
    }

    const targetGroup: WorkspaceOrderGroup = target.baseSettings.pinned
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
   * Boundary semantics: a regular workspace is pinned to the end of the
   * pinned group, a pinned one is unpinned to the start of the regular group

   * @param event - Drop event on the divider
   */
  async function onDividerDrop(event: DragEvent) {
    event.preventDefault();

    const draggedId = draggedWorkspaceId.value;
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
    if (draggedWorkspaceId.value === null) {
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
   * Move the workspace into the other group at the target position
   *
   * @description
   * The new `pinned` value is saved via the workspaces PATCH endpoint first;
   * only on success the id is moved in the local order (so a failed PATCH
   * leaves the order untouched — reconcile would return the id to its old
   * group anyway). `fetch` then refreshes the list (reconcile keeps the id in
   * its new group and position); when the moved workspace is the active one,
   * `fetchFull` refreshes its full data too (it also carries the base
   * settings)
   *
   * @param workspaceId - Id of the workspace to move
   * @param targetGroup - Group to move the workspace into
   * @param targetIndex - Target position index within the target group
   *
   * @return `true` when the move succeeded, `false` on PATCH failure
   */
  async function __moveAcrossGroups(
    workspaceId: WorkspaceBase["id"],
    targetGroup: WorkspaceOrderGroup,
    targetIndex: number,
  ): Promise<boolean> {
    // The unpin control is about to appear or disappear — drop the hover state
    clearUnpinHover();

    const result = await workspacesStore.update(workspaceId, {
      baseSettings: {
        pinned: targetGroup === "pinned",
      },
    });
    if (!result.ok) {
      return false;
    }

    orderStore.moveToGroup(workspaceId, targetGroup, targetIndex);

    await workspacesStore.fetch(undefined, {
      onError: "warning",
    });
    if (activeWorkspaceStore.activeId === workspaceId) {
      await workspacesStore.fetchFull(workspaceId, {
        onError: "warning",
      });
    }

    return true;
  }

  return {
    draggedWorkspaceId,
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
