/**
 * Notes space tests.
 *
 * @module-tag space/notes
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { shallowRef } from "vue";

const lifecycle = vi.hoisted(() => ({
  beforeUnmount: null as (() => void) | null,
  mounted: null as (() => Promise<void> | void) | null,
}));

vi.mock("#imports", async () => {
  const { shallowRef: createShallowRef } = await import("vue");

  return {
    nextTick: async () => undefined,
    onBeforeUnmount: (callback: () => void) => {
      lifecycle.beforeUnmount = callback;
    },
    onMounted: (callback: () => Promise<void> | void) => {
      lifecycle.mounted = callback;
    },
    shallowRef: createShallowRef,
  };
});

import useNotesMasonry from "~~/app/composables/useNotesMasonry.js";

class HTMLElementMock {
  children: HTMLElementMock[] = [];
  columnCount = "1";
  height: number;
  layoutStyle = {
    columnGap: "normal",
    getPropertyValue: (property: string) =>
      property === "--notes-column-count" ? this.columnCount : "",
    gridAutoRows: "auto",
  };
  style = {
    gridColumnStart: "",
    gridRowEnd: "",
  };

  constructor(height = 0) {
    this.height = height;
  }

  getBoundingClientRect() {
    return {
      height: this.height,
    } as DOMRect;
  }
}

class MutationObserverMock {
  static instances: MutationObserverMock[] = [];

  callback: MutationCallback;
  disconnect = vi.fn();
  observe = vi.fn();

  constructor(callback: MutationCallback) {
    this.callback = callback;
    MutationObserverMock.instances.push(this);
  }

  notify() {
    this.callback([], this as unknown as MutationObserver);
  }
}

class ResizeObserverMock {
  static instances: ResizeObserverMock[] = [];

  callback: ResizeObserverCallback;
  disconnect = vi.fn();
  observe = vi.fn();
  unobserve = vi.fn();

  constructor(callback: ResizeObserverCallback) {
    this.callback = callback;
    ResizeObserverMock.instances.push(this);
  }

  notify(target: HTMLElementMock, width: number) {
    this.callback(
      [
        {
          contentRect: {
            width,
          },
          target,
        } as unknown as ResizeObserverEntry,
      ],
      this as unknown as ResizeObserver,
    );
  }
}

async function __activate(list: HTMLElementMock) {
  const masonry = useNotesMasonry({
    listRef: shallowRef(list as unknown as HTMLElement),
  });
  const mounted = lifecycle.mounted;
  if (mounted === null) {
    throw new Error("Masonry mounted hook was not registered");
  }

  await mounted();
  return masonry;
}

describe("useNotesMasonry", () => {
  beforeEach(() => {
    lifecycle.beforeUnmount = null;
    lifecycle.mounted = null;
    MutationObserverMock.instances.length = 0;
    ResizeObserverMock.instances.length = 0;

    vi.stubGlobal("HTMLElement", HTMLElementMock);
    vi.stubGlobal("MutationObserver", MutationObserverMock);
    vi.stubGlobal("ResizeObserver", ResizeObserverMock);
    vi.stubGlobal(
      "getComputedStyle",
      (element: HTMLElementMock) => element.layoutStyle as CSSStyleDeclaration,
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("stacks DOM-ordered items in logical columns with the configured gap", async () => {
    const list = new HTMLElementMock();
    list.columnCount = "2";
    list.layoutStyle = {
      columnGap: "8px",
      getPropertyValue: list.layoutStyle.getPropertyValue,
      gridAutoRows: "1px",
    };
    const items = [
      new HTMLElementMock(100),
      new HTMLElementMock(50),
      new HTMLElementMock(25),
      new HTMLElementMock(75),
    ];
    list.children = items;

    const { isActive } = await __activate(list);

    expect(isActive.value).toBe(true);
    expect(items.map(({ style }) => style.gridColumnStart)).toEqual([
      "1",
      "2",
      "1",
      "2",
    ]);
    expect(items.map(({ style }) => style.gridRowEnd)).toEqual([
      "span 108",
      "span 58",
      "span 25",
      "span 75",
    ]);

    const resizeObserver = ResizeObserverMock.instances[0];
    const mutationObserver = MutationObserverMock.instances[0];
    if (!(resizeObserver && mutationObserver)) {
      throw new Error("Masonry observers were not created");
    }
    expect(resizeObserver.observe).toHaveBeenCalledTimes(5);
    expect(mutationObserver.observe).toHaveBeenCalledWith(list, {
      childList: true,
    });
  });

  it("reflows after resize and child changes, then releases owned state", async () => {
    const list = new HTMLElementMock();
    list.columnCount = "2";
    list.layoutStyle = {
      columnGap: "8px",
      getPropertyValue: list.layoutStyle.getPropertyValue,
      gridAutoRows: "1px",
    };
    const first = new HTMLElementMock(100);
    const removed = new HTMLElementMock(50);
    list.children = [
      first,
      removed,
    ];

    const { isActive } = await __activate(list);
    const resizeObserver = ResizeObserverMock.instances[0];
    const mutationObserver = MutationObserverMock.instances[0];
    if (!(resizeObserver && mutationObserver)) {
      throw new Error("Masonry observers were not created");
    }

    list.columnCount = "1";
    resizeObserver.notify(list, 200);

    expect(first.style.gridColumnStart).toBe("1");
    expect(first.style.gridRowEnd).toBe("span 108");
    expect(removed.style.gridColumnStart).toBe("1");
    expect(removed.style.gridRowEnd).toBe("span 50");

    const added = new HTMLElementMock(75);
    list.children = [
      first,
      added,
    ];
    mutationObserver.notify();

    expect(resizeObserver.unobserve).toHaveBeenCalledWith(removed);
    expect(removed.style.gridColumnStart).toBe("");
    expect(removed.style.gridRowEnd).toBe("");
    expect(added.style.gridColumnStart).toBe("1");
    expect(added.style.gridRowEnd).toBe("span 75");

    lifecycle.beforeUnmount?.();

    expect(isActive.value).toBe(false);
    expect(resizeObserver.disconnect).toHaveBeenCalledOnce();
    expect(mutationObserver.disconnect).toHaveBeenCalledOnce();
    expect(first.style.gridColumnStart).toBe("");
    expect(first.style.gridRowEnd).toBe("");
    expect(added.style.gridColumnStart).toBe("");
    expect(added.style.gridRowEnd).toBe("");
  });

  it("keeps the ordinary grid fallback without observer support", async () => {
    vi.stubGlobal("ResizeObserver", undefined);
    const list = new HTMLElementMock();
    const item = new HTMLElementMock(100);
    list.children = [
      item,
    ];

    const { isActive } = await __activate(list);

    expect(isActive.value).toBe(false);
    expect(item.style.gridColumnStart).toBe("");
    expect(item.style.gridRowEnd).toBe("");
    expect(MutationObserverMock.instances).toHaveLength(0);
  });
});
