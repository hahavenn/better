import {
  nextTick,
  onBeforeUnmount,
  onMounted,
  type Ref,
  shallowRef,
} from "#imports";

type UseNotesMasonryOptions = {
  /**
   * Notes list whose direct children are laid out as masonry cards.
   */
  listRef: Ref<HTMLElement | null>;
};

/**
 * Lay out notes in responsive, independently stacked columns.
 *
 * @description Keeps the DOM and `afterId` display order unchanged while
 * assigning every direct list child to a logical left-to-right column. Each
 * card receives a grid row span based on its natural height, so later cards
 * in the same column sit directly below it. The ordinary notes grid remains
 * as a progressive fallback when the required observer APIs are unavailable.
 *
 * @param options - Notes list element ref.
 * @return Whether the masonry CSS contract is active.
 */
export default function (options: UseNotesMasonryOptions) {
  const { listRef } = options;

  const isActive = shallowRef(false);

  let mutationObserver: MutationObserver | null = null;
  let resizeObserver: ResizeObserver | null = null;
  let listWidth: number | null = null;
  const observedItems = new Set<HTMLElement>();

  /**
   * Return the current direct masonry items in DOM order.
   *
   * @return Direct HTML element children of the notes list.
   */
  function __getItems(): HTMLElement[] {
    const listEl = listRef.value;
    if (listEl === null) {
      return [];
    }

    return Array.from(listEl.children).filter(
      (child): child is HTMLElement => child instanceof HTMLElement,
    );
  }

  /**
   * Resolve the rendered number of responsive grid columns.
   *
   * @description The component exposes its responsive CSS source of truth as
   * `--notes-column-count`. Unlike `grid-template-columns`, this value never
   * includes stale implicit tracks while masonry is being recalculated.
   *
   * @param listEl - Rendered notes list.
   * @return Positive column count, or `null` while the grid is not measurable.
   */
  function __getColumnCount(listEl: HTMLElement): number | null {
    const value = globalThis
      .getComputedStyle(listEl)
      .getPropertyValue("--notes-column-count");
    const count = Number.parseInt(value, 10);
    return Number.isInteger(count) && count > 0 ? count : null;
  }

  /**
   * Apply logical columns and measured row spans to every note card.
   */
  function __syncLayout() {
    const listEl = listRef.value;
    if (listEl === null || !isActive.value) {
      return;
    }

    const style = globalThis.getComputedStyle(listEl);
    const columnCount = __getColumnCount(listEl);
    const rowHeight = Number.parseFloat(style.gridAutoRows);
    const itemGap = Number.parseFloat(style.columnGap);
    if (columnCount === null || !Number.isFinite(rowHeight) || rowHeight <= 0) {
      return;
    }

    const items = __getItems();
    for (const [index, item] of items.entries()) {
      const columnIndex = index % columnCount;
      const isLastInColumn = index + columnCount >= items.length;
      const height = item.getBoundingClientRect().height;
      const gap = isLastInColumn || !Number.isFinite(itemGap) ? 0 : itemGap;
      const rowSpan = Math.max(Math.ceil((height + gap) / rowHeight), 1);
      const gridColumnStart = String(columnIndex + 1);
      const gridRowEnd = `span ${rowSpan}`;

      if (item.style.gridColumnStart !== gridColumnStart) {
        item.style.gridColumnStart = gridColumnStart;
      }
      if (item.style.gridRowEnd !== gridRowEnd) {
        item.style.gridRowEnd = gridRowEnd;
      }
    }
  }

  /**
   * Observe new direct children and stop observing removed ones.
   */
  function __reconcileObservedItems() {
    if (resizeObserver === null) {
      return;
    }

    const items = new Set(__getItems());
    for (const item of observedItems) {
      if (!items.has(item)) {
        resizeObserver.unobserve(item);
        item.style.gridColumnStart = "";
        item.style.gridRowEnd = "";
        observedItems.delete(item);
      }
    }
    for (const item of items) {
      if (!observedItems.has(item)) {
        resizeObserver.observe(item);
        observedItems.add(item);
      }
    }

    __syncLayout();
  }

  /**
   * Remove observer resources and task-owned inline grid properties.
   */
  function __cleanup() {
    mutationObserver?.disconnect();
    resizeObserver?.disconnect();
    mutationObserver = null;
    resizeObserver = null;
    listWidth = null;

    for (const item of observedItems) {
      item.style.gridColumnStart = "";
      item.style.gridRowEnd = "";
    }
    observedItems.clear();
    isActive.value = false;
  }

  onMounted(async () => {
    if (
      typeof globalThis.MutationObserver !== "function" ||
      typeof globalThis.ResizeObserver !== "function"
    ) {
      return;
    }

    isActive.value = true;
    await nextTick();

    const listEl = listRef.value;
    if (listEl === null) {
      isActive.value = false;
      return;
    }

    resizeObserver = new globalThis.ResizeObserver((entries) => {
      let shouldSync = false;

      for (const entry of entries) {
        if (entry.target !== listEl) {
          shouldSync = true;
          continue;
        }

        if (entry.contentRect.width !== listWidth) {
          listWidth = entry.contentRect.width;
          shouldSync = true;
        }
      }

      if (shouldSync) {
        __syncLayout();
      }
    });
    mutationObserver = new globalThis.MutationObserver(
      __reconcileObservedItems,
    );

    resizeObserver.observe(listEl);
    mutationObserver.observe(listEl, {
      childList: true,
    });
    __reconcileObservedItems();
  });

  onBeforeUnmount(__cleanup);

  return {
    isActive,
  };
}
