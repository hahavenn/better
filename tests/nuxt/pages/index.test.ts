import { mockNuxtImport, mountSuspended } from "@nuxt/test-utils/runtime";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { nextTick, type ShallowRef } from "vue";

import useSelectionStore from "~/stores/selection/index.js";

import SelectionActions from "~/components/shared/SelectionActions/SelectionActions.vue";
import HomePage from "~/pages/index.vue";

const mocks = vi.hoisted(() => ({
  activeWorkspace: {
    __v_isRef: true,
    value: null as {
      id: string;
    } | null,
  } as unknown as ShallowRef<{
    id: string;
  } | null>,
  fetch: vi.fn(),
  isMobile: {
    __v_isRef: true,
    value: false,
  },
  user: {
    __v_isRef: true,
    value: null as {
      id: string;
    } | null,
  },
  workspaces: {
    __v_isRef: true,
    value: [] as Array<{
      id: string;
    }>,
  },
}));

mockNuxtImport("useUserSession", () => () => ({
  user: mocks.user,
}));
vi.mock("~/stores/workspaces", () => ({
  default: () => ({
    fetch: mocks.fetch,
    workspaces: mocks.workspaces,
  }),
}));
vi.mock("~/composables/useActiveWorkspace.ts", async () => {
  const { shallowRef } = await vi.importActual<typeof import("vue")>("vue");
  mocks.activeWorkspace = shallowRef(null);

  return {
    default: () => mocks.activeWorkspace,
  };
});
vi.mock("~/composables/useBreakpoints.ts", () => ({
  default: () => ({
    isMobile: mocks.isMobile,
  }),
}));

const GLOBAL = {
  stubs: {
    ActiveWorkspace: true,
    EmptyWorkspace: true,
    WorkspacesActions: true,
    WorkspacesTabList: true,
  },
};

describe("home page", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.activeWorkspace.value = null;
    mocks.user.value = null;
    mocks.workspaces.value = [];
    useSelectionStore().reset();
  });

  afterEach(() => {
    document.body.innerHTML = "";
    vi.restoreAllMocks();
  });

  it("does not request workspaces for an anonymous visitor", async () => {
    const wrapper = await mountSuspended(HomePage, {
      global: GLOBAL,
    });

    expect(mocks.fetch).not.toHaveBeenCalled();
    expect(wrapper.find("empty-workspace-stub").exists()).toBe(true);
  });

  it("loads workspaces for an authenticated visitor", async () => {
    mocks.user.value = {
      id: "user-id",
    };

    await mountSuspended(HomePage, {
      global: GLOBAL,
    });

    expect(mocks.fetch).toHaveBeenCalledWith(undefined, {
      onError: {
        messageKey: "errors.load_failed",
        type: "error",
      },
    });
  });

  it("does not embed workspace creation in the home page", async () => {
    mocks.workspaces.value = [
      {
        id: "workspace-id",
      },
    ];
    mocks.activeWorkspace.value = {
      id: "workspace-id",
    };
    const wrapper = await mountSuspended(HomePage, {
      global: GLOBAL,
    });

    expect(wrapper.find("create-workspace-stub").exists()).toBe(false);
    expect(wrapper.find("active-workspace-stub").exists()).toBe(true);
  });

  it("renders the active workspace outside creation mode", async () => {
    mocks.workspaces.value = [
      {
        id: "workspace-id",
      },
    ];
    mocks.activeWorkspace.value = {
      id: "workspace-id",
    };

    const wrapper = await mountSuspended(HomePage, {
      global: GLOBAL,
    });

    expect(wrapper.find("active-workspace-stub").exists()).toBe(true);
    expect(wrapper.find("empty-workspace-stub").exists()).toBe(false);
  });

  it("renders one selection indicator from activation through reset", async () => {
    const selectionStore = useSelectionStore();
    selectionStore.activate();
    const wrapper = await mountSuspended(HomePage, {
      global: GLOBAL,
    });

    expect(wrapper.findAllComponents(SelectionActions)).toHaveLength(1);
    expect(document.body.textContent).toContain("Selected — 0");

    selectionStore.select("first-note-id");
    selectionStore.select("second-note-id");
    await nextTick();

    expect(document.body.textContent).toContain("Selected — 2");

    document.body
      .querySelector<HTMLButtonElement>('[data-action-log="selection.reset"]')
      ?.click();
    await nextTick();

    expect(selectionStore.isActive).toBe(false);
    expect(selectionStore.selectedIds).toEqual([]);
    expect(wrapper.findComponent(SelectionActions).exists()).toBe(false);
  });

  it("clears selection when the active workspace changes", async () => {
    mocks.activeWorkspace.value = {
      id: "first-workspace-id",
    };
    const wrapper = await mountSuspended(HomePage, {
      global: GLOBAL,
    });
    const selectionStore = useSelectionStore();
    selectionStore.activate();
    selectionStore.select("note-id");

    mocks.activeWorkspace.value = {
      id: "second-workspace-id",
    };
    await nextTick();

    expect(selectionStore.isActive).toBe(false);
    expect(selectionStore.selectedIds).toEqual([]);
    wrapper.unmount();
  });

  it("clears selection when the page unmounts", async () => {
    const wrapper = await mountSuspended(HomePage, {
      global: GLOBAL,
    });
    const selectionStore = useSelectionStore();
    selectionStore.activate();
    selectionStore.select("note-id");

    wrapper.unmount();

    expect(selectionStore.isActive).toBe(false);
    expect(selectionStore.selectedIds).toEqual([]);
  });
});
