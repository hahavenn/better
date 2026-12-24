/**
 * Tests for spaces.
 *
 * @module-tag spaces
 */

import { mountSuspended } from "@nuxt/test-utils/runtime";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { computed, reactive, shallowRef } from "vue";

import themePalette from "~~/tests/nuxt/helpers/themePalette.js";

import UiButton from "~/components/ui/Button/UiButton.vue";
import UiDropdown from "~/components/ui/Dropdown/UiDropdown.vue";
import UiIcon from "~/components/ui/Icon/UiIcon.vue";
import UiSelect from "~/components/ui/Select/UiSelect.vue";

const activeSpace = shallowRef<Space | null>(null);
const isMobile = shallowRef(false);
const reducedMotion = shallowRef(false);
const pinnedSpaces = shallowRef<Space[]>([]);
const regularSpaces = shallowRef<Space[]>([]);
const spaces = shallowRef<Space[]>([]);

const setActiveMock = vi.fn();
const updateMock = vi.fn();
const fetchMock = vi.fn();
const fetchFullMock = vi.fn();
const loggerAddMock = vi.fn();
const previousActionLogger = globalThis.betterActionLogger;

const activeStore = reactive({
  activeId: null as string | null,
  setActive: setActiveMock,
});
const spacesStore = reactive({
  isArchive: shallowRef(false),
  archivedSpaces: shallowRef<Space[]>([]),
  fetch: fetchMock,
  fetchFull: fetchFullMock,
  update: updateMock,
  spaces,
});

vi.mock("~/stores/spaces/index.ts", () => ({
  default: () => spacesStore,
}));

vi.mock("~/stores/spaces/active.ts", () => ({
  default: () => activeStore,
}));

vi.mock("~/composables/useActiveSpace.ts", () => ({
  default: () => computed(() => activeSpace.value),
}));

vi.mock("~/composables/useBreakpoints.ts", () => ({
  default: () => ({
    isMobile,
  }),
}));

vi.mock("~/composables/useReducedMotion.js", () => ({
  default: () => reducedMotion,
}));

vi.mock("~/composables/useSpacesOrder.ts", () => ({
  default: () => ({
    pinnedSpaces,
    regularSpaces,
  }),
}));

vi.mock("~/composables/useSpacesTabsDragAndDrop.ts", () => ({
  default: () => ({
    draggedSpaceId: {
      value: null,
    },
    dropIndicator: {
      value: null,
    },
    dropOnDivider: {
      value: false,
    },
    onDragend: vi.fn(),
    onDragleave: vi.fn(),
    onDragover: vi.fn(),
    onDragstart: vi.fn(),
    onDividerDragleave: vi.fn(),
    onDividerDragover: vi.fn(),
    onDividerDrop: vi.fn(),
    onReorderKeydown: vi.fn(),
    onTablistDragover: vi.fn(),
    onTablistDrop: vi.fn(),
  }),
}));

import SpacesTabList from "~/components/spaces/SpacesTabList.vue";

type Space = {
  id: string;
  name: string | null;
  type: "notes" | "passwords";
  baseSettings: {
    deleteRequiresPassword: boolean;
    pinned: boolean;
  };
  createdAt: string;
  description: string | null;
  updatedAt: string;
  userId: string;
};

function space(id: string, pinned: boolean, name: string | null = id): Space {
  return {
    id,
    name,
    type: "notes",
    baseSettings: {
      deleteRequiresPassword: false,
      pinned,
    },
    createdAt: "2026-01-01T00:00:00.000Z",
    description: null,
    updatedAt: "2026-01-01T00:00:00.000Z",
    userId: "user-id",
  };
}

describe("SpacesTabList", () => {
  beforeEach(() => {
    const pinned = space("pinned", true, "Pinned");
    const first = space("first", false, "First");
    const second = space("second", false, "Second");
    second.type = "passwords";

    spacesStore.isArchive = false;
    isMobile.value = false;
    reducedMotion.value = false;
    pinnedSpaces.value = [
      pinned,
    ];
    regularSpaces.value = [
      first,
      second,
    ];
    spaces.value = [
      pinned,
      first,
      second,
    ];
    activeSpace.value = first;
    activeStore.activeId = first.id;
    loggerAddMock.mockReset();
    globalThis.betterActionLogger = {
      add: loggerAddMock,
      disable: vi.fn(),
      enable: vi.fn(),
      getActions: () => [],
      isEnabled: () => false,
    };
    setActiveMock.mockReset();
    updateMock.mockReset().mockResolvedValue({
      data: undefined,
      ok: true,
    });
    fetchMock.mockReset().mockResolvedValue({
      data: [],
      ok: true,
    });
    fetchFullMock.mockReset().mockResolvedValue({
      data: {},
      ok: true,
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    if (previousActionLogger) {
      globalThis.betterActionLogger = previousActionLogger;
    } else {
      Reflect.deleteProperty(globalThis, "betterActionLogger");
    }
  });

  it("renders ordered desktop tabs with a divider between groups", async () => {
    const wrapper = await mountSuspended(SpacesTabList, {
      props: {
        mobileMaxWidth: undefined,
      },
    });
    const tabs = wrapper.findAll('[role="tab"]');

    expect(
      tabs.slice(1).map((tab) => tab.getComponent(UiIcon).props("icon")),
    ).toEqual([
      "notes",
      "key",
    ]);
    expect(tabs.map((tab) => tab.text())).toEqual([
      "Pinned",
      "First",
      "Second",
    ]);
    expect(wrapper.findAll(".divider")).toHaveLength(1);
    expect(tabs[1]?.attributes("aria-selected")).toBe("true");
    expect(wrapper.get('[role="tablist"]').attributes("aria-describedby")).toBe(
      "spaces-tablist-hint",
    );
  });

  it("activates a clicked tab and emits select", async () => {
    const wrapper = await mountSuspended(SpacesTabList, {
      props: {
        mobileMaxWidth: undefined,
      },
    });

    await wrapper.findAll('[role="tab"]')[2]?.trigger("click");

    expect(setActiveMock).toHaveBeenCalledWith("second");
    expect(wrapper.emitted("select")).toHaveLength(1);
  });

  it("opens a filled button dropdown with ordered spaces and the current selection", async () => {
    const wrapper = await mountSuspended(SpacesTabList, {
      attachTo: document.body,
      props: {
        mobileMaxWidth: undefined,
      },
    });
    const dropdown = wrapper.getComponent(UiDropdown);
    const trigger = dropdown.getComponent(UiButton);

    expect(wrapper.findComponent(UiSelect).exists()).toBe(false);
    expect(trigger.props()).toMatchObject({
      square: true,
    });
    expect(trigger.props("noBackground")).toBeFalsy();
    expect(trigger.attributes("aria-expanded")).toBe("false");
    expect(trigger.getComponent(UiIcon).props("icon")).toBe("expand");
    await trigger.trigger("click");

    const group = dropdown.get("fieldset");
    expect(trigger.attributes("aria-expanded")).toBe("true");
    expect(trigger.getComponent(UiIcon).props("icon")).toBe("collapse");
    expect(group.findAll("button").map((button) => button.text())).toEqual([
      "Pinned",
      "First",
      "Second",
    ]);
    expect(group.get('button[aria-pressed="true"]').text()).toBe("First");
    expect(document.activeElement).toBe(
      group.get('button[aria-pressed="true"]').element,
    );
    expect(
      wrapper
        .findAllComponents(UiIcon)
        .filter((icon) => group.element.contains(icon.element))
        .map((icon) => icon.props("icon")),
    ).toEqual([
      "keep",
      "notes",
      "notes",
      "check",
      "key",
    ]);
    expect(loggerAddMock).not.toHaveBeenCalled();

    await group.findAll("button")[2]?.trigger("click");
    expect(setActiveMock).toHaveBeenCalledExactlyOnceWith("second");
    expect(loggerAddMock).toHaveBeenCalledExactlyOnceWith("space.open");
    expect(wrapper.emitted("select")).toHaveLength(1);
    expect(trigger.attributes("aria-expanded")).toBe("false");
    expect(document.activeElement).toBe(trigger.element);
    wrapper.unmount();
  });

  it("reflects external selection and closes a current-space choice without logging", async () => {
    const wrapper = await mountSuspended(SpacesTabList, {
      props: {
        mobileMaxWidth: undefined,
      },
    });
    const dropdown = wrapper.getComponent(UiDropdown);
    const trigger = dropdown.getComponent(UiButton);
    await trigger.trigger("click");
    activeSpace.value = regularSpaces.value[1] ?? null;
    await wrapper.vm.$nextTick();

    const current = dropdown.get('button[aria-pressed="true"]');
    expect(current.text()).toBe("Second");
    await current.trigger("click");
    expect(trigger.attributes("aria-expanded")).toBe("false");
    expect(setActiveMock).not.toHaveBeenCalled();
    expect(loggerAddMock).not.toHaveBeenCalled();
    wrapper.unmount();
  });

  it("moves dropdown focus with arrows and restores the trigger on Escape", async () => {
    const wrapper = await mountSuspended(SpacesTabList, {
      attachTo: document.body,
      props: {
        mobileMaxWidth: undefined,
      },
    });
    const dropdown = wrapper.getComponent(UiDropdown);
    const trigger = dropdown.getComponent(UiButton);
    await trigger.trigger("click");
    const group = dropdown.get("fieldset");
    const buttons = group.findAll("button");
    await group.trigger("keydown", {
      key: "ArrowDown",
    });
    expect(document.activeElement).toBe(buttons[2]?.element);
    await group.trigger("keydown", {
      key: "ArrowUp",
    });
    expect(document.activeElement).toBe(buttons[1]?.element);
    await group.trigger("keydown", {
      key: "Home",
    });
    expect(document.activeElement).toBe(buttons[0]?.element);
    await group.trigger("keydown", {
      key: "End",
    });
    expect(document.activeElement).toBe(buttons[2]?.element);
    expect(setActiveMock).not.toHaveBeenCalled();
    await group.trigger("keydown", {
      key: "Escape",
    });
    expect(trigger.attributes("aria-expanded")).toBe("false");
    expect(document.activeElement).toBe(trigger.element);
    wrapper.unmount();
  });

  it("releases an open desktop dropdown when switching to mobile", async () => {
    const wrapper = await mountSuspended(SpacesTabList, {
      props: {
        mobileMaxWidth: undefined,
      },
    });
    await wrapper
      .getComponent(UiDropdown)
      .getComponent(UiButton)
      .trigger("click");
    isMobile.value = true;
    await wrapper.vm.$nextTick();
    expect(wrapper.findComponent(UiDropdown).exists()).toBe(false);
    expect(wrapper.findAllComponents(UiSelect)).toHaveLength(1);
    isMobile.value = false;
    await wrapper.vm.$nextTick();
    expect(
      wrapper
        .getComponent(UiDropdown)
        .getComponent(UiButton)
        .attributes("aria-expanded"),
    ).toBe("false");
    wrapper.unmount();
  });

  it("scrolls tabs with a vertical wheel and releases page scrolling at the edges", async () => {
    const wrapper = await mountSuspended(SpacesTabList, {
      props: {
        mobileMaxWidth: undefined,
      },
    });
    const tablist = wrapper.get('[role="tablist"]').element as HTMLElement;
    Object.defineProperties(tablist, {
      clientWidth: {
        configurable: true,
        value: 300,
      },
      scrollWidth: {
        configurable: true,
        value: 800,
      },
    });
    const scrollTo = vi
      .spyOn(tablist, "scrollTo")
      .mockImplementation((options: ScrollToOptions | number | undefined) => {
        if (typeof options === "object") {
          tablist.scrollLeft = options.left ?? 0;
        }
      });
    const wheel = (options: WheelEventInit) => {
      const event = new WheelEvent("wheel", {
        cancelable: true,
        ...options,
      });
      // happy-dom's WheelEvent does not inherit MouseEvent modifier keys.
      Object.defineProperties(event, {
        ctrlKey: {
          value: options.ctrlKey ?? false,
        },
        shiftKey: {
          value: options.shiftKey ?? false,
        },
      });
      tablist.dispatchEvent(event);
      return event;
    };

    expect(
      wheel({
        deltaY: 120,
      }).defaultPrevented,
    ).toBe(true);
    expect(tablist.scrollLeft).toBe(120);
    expect(scrollTo).toHaveBeenLastCalledWith({
      left: 120,
      behavior: "instant",
    });
    expect(
      wheel({
        deltaY: -40,
      }).defaultPrevented,
    ).toBe(true);
    expect(tablist.scrollLeft).toBe(80);
    expect(
      wheel({
        deltaY: 1000,
      }).defaultPrevented,
    ).toBe(true);
    expect(tablist.scrollLeft).toBe(500);
    expect(
      wheel({
        deltaY: 120,
      }).defaultPrevented,
    ).toBe(false);
    expect(
      wheel({
        deltaY: -1000,
      }).defaultPrevented,
    ).toBe(true);
    expect(tablist.scrollLeft).toBe(0);
    expect(
      wheel({
        deltaY: -120,
      }).defaultPrevented,
    ).toBe(false);

    scrollTo.mockClear();
    for (const options of [
      {
        deltaX: 120,
      },
      {
        deltaX: 20,
        deltaY: 100,
      },
      {
        ctrlKey: true,
        deltaY: 120,
      },
      {
        shiftKey: true,
        deltaY: 120,
      },
      {
        deltaY: 0,
      },
    ]) {
      expect(wheel(options).defaultPrevented).toBe(false);
    }
    expect(scrollTo).not.toHaveBeenCalled();

    Object.defineProperty(tablist, "scrollWidth", {
      value: 300,
    });
    expect(
      wheel({
        deltaY: 120,
      }).defaultPrevented,
    ).toBe(false);
    expect(scrollTo).not.toHaveBeenCalled();
    expect(setActiveMock).not.toHaveBeenCalled();
    wrapper.unmount();
  });

  it("updates scroll controls from measurements and releases observers and listeners", async () => {
    const observers: ResizeObserverMock[] = [];
    class ResizeObserverMock implements ResizeObserver {
      callback: ResizeObserverCallback;
      observe = vi.fn<(target: Element) => void>();
      unobserve = vi.fn<(target: Element) => void>();
      disconnect = vi.fn();

      constructor(callback: ResizeObserverCallback) {
        this.callback = callback;
        observers.push(this);
      }
    }
    vi.stubGlobal("ResizeObserver", ResizeObserverMock);
    const wrapper = await mountSuspended(SpacesTabList, {
      attachTo: document.body,
      props: {
        mobileMaxWidth: undefined,
      },
    });
    const tablist = wrapper.get('[role="tablist"]').element as HTMLElement;
    let contentWidth = 900;
    Object.defineProperties(tablist, {
      clientWidth: {
        configurable: true,
        value: 300,
      },
      scrollWidth: {
        configurable: true,
        get: () => contentWidth,
      },
    });
    const observer = observers.find((entry) =>
      entry.observe.mock.calls.some(([element]) => element === tablist),
    );
    if (!observer) {
      throw new Error("Tab viewport observer was not registered");
    }
    observer.callback([], observer);
    await wrapper.vm.$nextTick();
    expect(wrapper.find('[data-action-log="space.scrollLeft"]').exists()).toBe(
      false,
    );
    expect(wrapper.find('[data-action-log="space.scrollRight"]').exists()).toBe(
      true,
    );
    expect(observer?.observe).toHaveBeenCalledTimes(2);
    const scrollTo = vi
      .spyOn(tablist, "scrollTo")
      .mockImplementation((options: ScrollToOptions | number | undefined) => {
        if (typeof options === "object") {
          tablist.scrollLeft = options.left ?? 0;
        }
      });
    await wrapper.get('[data-action-log="space.scrollRight"]').trigger("click");
    expect(scrollTo).toHaveBeenLastCalledWith({
      left: 300,
      behavior: "smooth",
    });
    expect(document.activeElement).toBe(
      wrapper.get('[data-action-log="space.scrollRight"]').element,
    );
    await wrapper.get('[data-action-log="space.scrollRight"]').trigger("click");
    expect(scrollTo).toHaveBeenLastCalledWith({
      left: 600,
      behavior: "smooth",
    });
    expect(wrapper.find('[data-action-log="space.scrollRight"]').exists()).toBe(
      false,
    );
    expect(document.activeElement).toBe(
      wrapper.get('[data-action-log="space.scrollLeft"]').element,
    );
    await wrapper.get('[data-action-log="space.scrollLeft"]').trigger("click");
    expect(scrollTo).toHaveBeenLastCalledWith({
      left: 300,
      behavior: "smooth",
    });

    contentWidth = 300;
    tablist.scrollLeft = 0;
    observer?.callback([], observer);
    await wrapper.vm.$nextTick();
    expect(wrapper.find('[data-action-log="space.scrollLeft"]').exists()).toBe(
      false,
    );
    expect(wrapper.find('[data-action-log="space.scrollRight"]').exists()).toBe(
      false,
    );
    const removeListener = vi.spyOn(tablist, "removeEventListener");
    isMobile.value = true;
    await wrapper.vm.$nextTick();
    expect(observer?.disconnect).toHaveBeenCalledOnce();
    expect(
      removeListener.mock.calls.some(([event]) => event === "scroll"),
    ).toBe(true);
    isMobile.value = false;
    await wrapper.vm.$nextTick();
    const newTablist = wrapper.get('[role="tablist"]').element;
    const newObserver = observers.find((entry) =>
      entry.observe.mock.calls.some(([element]) => element === newTablist),
    );
    expect(newObserver).toBeDefined();
    wrapper.unmount();
    expect(newObserver?.disconnect).toHaveBeenCalledOnce();
    expect(setActiveMock).not.toHaveBeenCalled();
  });

  it.each([
    false,
    true,
  ])(
    "retains focus when deferred scrolling reaches an edge (reduced motion: %s)",
    async (reduce) => {
      reducedMotion.value = reduce;
      const wrapper = await mountSuspended(SpacesTabList, {
        attachTo: document.body,
        props: {
          mobileMaxWidth: undefined,
        },
      });
      const tablist = wrapper.get('[role="tablist"]').element as HTMLElement;
      Object.defineProperties(tablist, {
        clientWidth: {
          value: 300,
        },
        scrollWidth: {
          value: 900,
        },
      });
      tablist.scrollLeft = 300;
      tablist.dispatchEvent(new Event("scroll"));
      await wrapper.vm.$nextTick();
      const scrollTo = vi
        .spyOn(tablist, "scrollTo")
        .mockImplementation(() => undefined);
      await wrapper
        .get('[data-action-log="space.scrollRight"]')
        .trigger("click");
      expect(scrollTo).toHaveBeenLastCalledWith({
        left: 600,
        behavior: reduce ? "instant" : "smooth",
      });
      tablist.scrollLeft = 600;
      tablist.dispatchEvent(new Event("scroll"));
      await wrapper.vm.$nextTick();
      expect(
        wrapper.find('[data-action-log="space.scrollRight"]').exists(),
      ).toBe(false);
      expect(document.activeElement).toBe(
        wrapper.get('[data-action-log="space.scrollLeft"]').element,
      );
      tablist.scrollLeft = 300;
      await wrapper
        .get('[data-action-log="space.scrollLeft"]')
        .trigger("click");
      expect(scrollTo).toHaveBeenLastCalledWith({
        left: 0,
        behavior: reduce ? "instant" : "smooth",
      });
      tablist.scrollLeft = 0;
      tablist.dispatchEvent(new Event("scroll"));
      await wrapper.vm.$nextTick();
      expect(
        wrapper.find('[data-action-log="space.scrollLeft"]').exists(),
      ).toBe(false);
      expect(document.activeElement).toBe(
        wrapper.get('[data-action-log="space.scrollRight"]').element,
      );
      wrapper.unmount();
    },
  );

  it("normalizes line and page wheel units and releases the desktop listener", async () => {
    const wrapper = await mountSuspended(SpacesTabList, {
      attachTo: document.body,
      props: {
        mobileMaxWidth: undefined,
      },
    });
    const tablist = wrapper.get('[role="tablist"]').element as HTMLElement;
    tablist.style.lineHeight = "20px";
    Object.defineProperties(tablist, {
      clientWidth: {
        value: 300,
      },
      scrollWidth: {
        value: 1000,
      },
    });
    const scrollTo = vi.spyOn(tablist, "scrollTo");
    tablist.dispatchEvent(
      new WheelEvent("wheel", {
        cancelable: true,
        deltaY: 3,
        deltaMode: WheelEvent.DOM_DELTA_LINE,
      }),
    );
    expect(scrollTo).toHaveBeenLastCalledWith({
      left: 60,
      behavior: "instant",
    });
    tablist.scrollLeft = 60;
    tablist.dispatchEvent(
      new WheelEvent("wheel", {
        cancelable: true,
        deltaY: 1,
        deltaMode: WheelEvent.DOM_DELTA_PAGE,
      }),
    );
    expect(scrollTo).toHaveBeenLastCalledWith({
      left: 360,
      behavior: "instant",
    });

    isMobile.value = true;
    await wrapper.vm.$nextTick();
    scrollTo.mockClear();
    const event = new WheelEvent("wheel", {
      cancelable: true,
      deltaY: 120,
    });
    tablist.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(false);
    expect(scrollTo).not.toHaveBeenCalled();
    wrapper.unmount();
  });

  it("supports automatic keyboard activation", async () => {
    const wrapper = await mountSuspended(SpacesTabList, {
      attachTo: document.body,
      props: {
        mobileMaxWidth: undefined,
      },
    });

    await wrapper.get('[role="tablist"]').trigger("keydown", {
      key: "ArrowRight",
    });

    expect(setActiveMock).toHaveBeenCalledWith("second");
    expect(loggerAddMock).toHaveBeenCalledOnce();
    expect(loggerAddMock).toHaveBeenCalledWith("space.open");
    expect(document.activeElement).toBe(
      wrapper.findAll('[role="tab"]')[2]?.element,
    );
    wrapper.unmount();
  });

  it("unpins a space and refreshes active full data", async () => {
    activeStore.activeId = "pinned";
    activeSpace.value = pinnedSpaces.value[0] ?? null;
    const wrapper = await mountSuspended(SpacesTabList, {
      props: {
        mobileMaxWidth: undefined,
      },
    });

    await wrapper.get('[role="button"].unpin').trigger("click");

    expect(updateMock).toHaveBeenCalledWith("pinned", {
      baseSettings: {
        pinned: false,
      },
    });
    expect(fetchMock).toHaveBeenCalledWith(undefined, {
      onError: "warning",
    });
    expect(fetchFullMock).toHaveBeenCalledWith("pinned", {
      onError: "warning",
    });
  });

  it("uses a select with the active value on mobile", async () => {
    isMobile.value = true;
    const wrapper = await mountSuspended(SpacesTabList, {
      props: {
        mobileMaxWidth: 320,
      },
    });
    const select = wrapper.getComponent(UiSelect);

    expect(select.props("modelValue")).toMatchObject({
      id: "first",
      name: "First",
      icon: "notes",
    });
    expect(select.props("options")).toMatchObject([
      {
        id: "pinned",
        prefixIcon: "keep",
        icon: "notes",
      },
      {
        id: "first",
        icon: "notes",
      },
      {
        id: "second",
        icon: "key",
      },
    ]);
    spacesStore.archivedSpaces = [
      space("pinned", true),
    ];
    spacesStore.isArchive = true;
    activeStore.activeId = "pinned";
    await wrapper.vm.$nextTick();
    expect(select.props("modelValue")).toMatchObject({
      id: "pinned",
      icon: "notes",
      prefixIcon: undefined,
    });
    expect(select.attributes("data-action-log")).toBeUndefined();
    expect(select.attributes("style")).toContain("max-width: 320px");
    expect(wrapper.find('[role="tablist"]').exists()).toBe(false);
  });

  it("uses the global untitled-space message without an i18n fallback warning", async () => {
    const untitled = space("untitled", false, null);
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    isMobile.value = true;
    pinnedSpaces.value = [];
    regularSpaces.value = [
      untitled,
    ];
    spaces.value = [
      untitled,
    ];
    activeSpace.value = untitled;
    activeStore.activeId = untitled.id;

    const wrapper = await mountSuspended(SpacesTabList, {
      props: {
        mobileMaxWidth: undefined,
      },
    });
    const select = wrapper.getComponent(UiSelect);

    expect(select.props("modelValue")).toMatchObject({
      id: "untitled",
      name: "Untitled",
    });
    expect(warn).not.toHaveBeenCalled();
  });

  it("logs only a real mobile space selection", async () => {
    isMobile.value = true;
    const wrapper = await mountSuspended(SpacesTabList, {
      props: {
        mobileMaxWidth: undefined,
      },
    });
    const select = wrapper.getComponent(UiSelect);
    const currentOption = select.props("modelValue");
    const secondOption = select
      .props("options")
      .find((option) => option.id === "second");

    select.vm.$emit("selected", currentOption);
    await wrapper.vm.$nextTick();

    expect(loggerAddMock).not.toHaveBeenCalled();
    expect(setActiveMock).not.toHaveBeenCalled();

    select.vm.$emit("selected", secondOption);
    await wrapper.vm.$nextTick();

    expect(loggerAddMock).toHaveBeenCalledOnce();
    expect(loggerAddMock).toHaveBeenCalledWith("space.open");
    expect(setActiveMock).toHaveBeenCalledWith("second");

    loggerAddMock.mockClear();
    setActiveMock.mockClear();
    activeSpace.value = regularSpaces.value[1] ?? null;
    await wrapper.vm.$nextTick();

    expect(loggerAddMock).not.toHaveBeenCalled();
    expect(setActiveMock).not.toHaveBeenCalled();
  });

  it("focuses the active desktop tab through its exposed API", async () => {
    const wrapper = await mountSuspended(SpacesTabList, {
      attachTo: document.body,
      props: {
        mobileMaxWidth: undefined,
      },
    });

    wrapper.vm.focusActive();

    expect(document.activeElement).toBe(
      wrapper.findAll('[role="tab"]')[1]?.element,
    );
    wrapper.unmount();
  });
  it("uses transparent inactive tabs and a themed mobile select without changing selection", async () => {
    const theme = themePalette("blue");
    const wrapper = await mountSuspended(SpacesTabList, {
      global: {
        provide: theme.provide,
      },
    });
    const tabs = wrapper
      .findAllComponents(UiButton)
      .filter((button) => button.attributes("role") === "tab");
    expect(tabs).toHaveLength(3);
    for (const tab of tabs) {
      expect(tab.props()).toMatchObject({
        useThematicPalette: true,
        noBackground: tab.attributes("aria-selected") !== "true",
      });
    }
    isMobile.value = true;
    await wrapper.vm.$nextTick();
    expect(wrapper.getComponent(UiSelect).props()).toMatchObject({
      useThematicPalette: true,
      modelValue: {
        id: "first",
        name: "First",
      },
    });
    theme.palette.value = "forest";
    await wrapper.vm.$nextTick();
    expect(wrapper.getComponent(UiSelect).props("modelValue")).toMatchObject({
      id: "first",
    });
    expect(setActiveMock).not.toHaveBeenCalled();
    wrapper.unmount();
  });
});
