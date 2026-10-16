import { mountSuspended } from "@nuxt/test-utils/runtime";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { computed, reactive, shallowRef } from "vue";

import UiSelect from "~/components/ui/Select/UiSelect.vue";

const activeWorkspace = shallowRef<Workspace | null>(null);
const isMobile = shallowRef(false);
const pinnedWorkspaces = shallowRef<Workspace[]>([]);
const regularWorkspaces = shallowRef<Workspace[]>([]);
const workspaces = shallowRef<Workspace[]>([]);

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
const workspacesStore = reactive({
  fetch: fetchMock,
  fetchFull: fetchFullMock,
  update: updateMock,
  workspaces,
});

vi.mock("~/stores/workspaces/index.ts", () => ({
  default: () => workspacesStore,
}));

vi.mock("~/stores/workspaces/active.ts", () => ({
  default: () => activeStore,
}));

vi.mock("~/composables/useActiveWorkspace.ts", () => ({
  default: () => computed(() => activeWorkspace.value),
}));

vi.mock("~/composables/useBreakpoints.ts", () => ({
  default: () => ({
    isMobile,
  }),
}));

vi.mock("~/composables/useWorkspacesOrder.ts", () => ({
  default: () => ({
    pinnedWorkspaces,
    regularWorkspaces,
  }),
}));

vi.mock("~/composables/useWorkspacesTabsDragAndDrop.ts", () => ({
  default: () => ({
    draggedWorkspaceId: {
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

import WorkspacesTabList from "~/components/workspaces/WorkspacesTabList.vue";

type Workspace = {
  id: string;
  name: string | null;
  type: "notes";
  baseSettings: {
    pinned: boolean;
  };
  createdAt: string;
  description: string | null;
  updatedAt: string;
  userId: string;
};

function workspace(id: string, pinned: boolean, name = id): Workspace {
  return {
    id,
    name,
    type: "notes",
    baseSettings: {
      pinned,
    },
    createdAt: "2026-01-01T00:00:00.000Z",
    description: null,
    updatedAt: "2026-01-01T00:00:00.000Z",
    userId: "user-id",
  };
}

describe("WorkspacesTabList", () => {
  beforeEach(() => {
    const pinned = workspace("pinned", true, "Pinned");
    const first = workspace("first", false, "First");
    const second = workspace("second", false, "Second");

    isMobile.value = false;
    pinnedWorkspaces.value = [
      pinned,
    ];
    regularWorkspaces.value = [
      first,
      second,
    ];
    workspaces.value = [
      pinned,
      first,
      second,
    ];
    activeWorkspace.value = first;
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
    if (previousActionLogger) {
      globalThis.betterActionLogger = previousActionLogger;
    } else {
      Reflect.deleteProperty(globalThis, "betterActionLogger");
    }
  });

  it("renders ordered desktop tabs with a divider between groups", async () => {
    const wrapper = await mountSuspended(WorkspacesTabList, {
      props: {
        mobileMaxWidth: undefined,
      },
    });
    const tabs = wrapper.findAll('[role="tab"]');

    expect(tabs.map((tab) => tab.text())).toEqual([
      "Pinned",
      "First",
      "Second",
    ]);
    expect(wrapper.findAll(".divider")).toHaveLength(1);
    expect(tabs[1]?.attributes("aria-selected")).toBe("true");
    expect(wrapper.get('[role="tablist"]').attributes("aria-describedby")).toBe(
      "workspaces-tablist-hint",
    );
  });

  it("activates a clicked tab and emits select", async () => {
    const wrapper = await mountSuspended(WorkspacesTabList, {
      props: {
        mobileMaxWidth: undefined,
      },
    });

    await wrapper.findAll('[role="tab"]')[2]?.trigger("click");

    expect(setActiveMock).toHaveBeenCalledWith("second");
    expect(wrapper.emitted("select")).toHaveLength(1);
  });

  it("supports automatic keyboard activation", async () => {
    const wrapper = await mountSuspended(WorkspacesTabList, {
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
    expect(loggerAddMock).toHaveBeenCalledWith("workspace.open");
    expect(document.activeElement).toBe(
      wrapper.findAll('[role="tab"]')[2]?.element,
    );
    wrapper.unmount();
  });

  it("unpins a workspace and refreshes active full data", async () => {
    activeStore.activeId = "pinned";
    activeWorkspace.value = pinnedWorkspaces.value[0] ?? null;
    const wrapper = await mountSuspended(WorkspacesTabList, {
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
    const wrapper = await mountSuspended(WorkspacesTabList, {
      props: {
        mobileMaxWidth: 320,
      },
    });
    const select = wrapper.getComponent(UiSelect);

    expect(select.props("modelValue")).toMatchObject({
      id: "first",
      name: "First",
    });
    expect(select.attributes("data-action-log")).toBeUndefined();
    expect(select.attributes("style")).toContain("max-width: 320px");
    expect(wrapper.find('[role="tablist"]').exists()).toBe(false);
  });

  it("logs only a real mobile workspace selection", async () => {
    isMobile.value = true;
    const wrapper = await mountSuspended(WorkspacesTabList, {
      props: {
        mobileMaxWidth: undefined,
      },
    });
    const select = wrapper.getComponent(UiSelect);
    const currentOption = select.props("modelValue");
    const secondOption = select
      .props("options")
      .find((option) => option.id === "second");

    select.vm.$emit("update:modelValue", currentOption);
    await wrapper.vm.$nextTick();

    expect(loggerAddMock).not.toHaveBeenCalled();
    expect(setActiveMock).not.toHaveBeenCalled();

    select.vm.$emit("update:modelValue", secondOption);
    await wrapper.vm.$nextTick();

    expect(loggerAddMock).toHaveBeenCalledOnce();
    expect(loggerAddMock).toHaveBeenCalledWith("workspace.open");
    expect(setActiveMock).toHaveBeenCalledWith("second");

    loggerAddMock.mockClear();
    setActiveMock.mockClear();
    activeWorkspace.value = regularWorkspaces.value[1] ?? null;
    await wrapper.vm.$nextTick();

    expect(loggerAddMock).not.toHaveBeenCalled();
    expect(setActiveMock).not.toHaveBeenCalled();
  });

  it("focuses the active desktop tab through its exposed API", async () => {
    const wrapper = await mountSuspended(WorkspacesTabList, {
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
});
