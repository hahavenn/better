/**
 * Tests for spaces.
 *
 * @module-tag spaces
 */
import { mockNuxtImport, mountSuspended } from "@nuxt/test-utils/runtime";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { nextTick, type ShallowRef } from "vue";

import useSelectionStore from "~/stores/selection/index.js";
import useSpaceCreationStore from "~/stores/spaces/creation.js";

import CreateSpace from "~/components/spaces/CreateSpace.vue";
import HomePage from "~/pages/index.vue";

const mocks = vi.hoisted(() => ({
  activeSpace: {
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
  spaces: {
    __v_isRef: true,
    value: [] as Array<{
      id: string;
    }>,
  },
}));

mockNuxtImport("useUserSession", () => () => ({
  user: mocks.user,
}));
vi.mock("~/stores/spaces", () => ({
  default: () => ({
    fetch: mocks.fetch,
    spaces: mocks.spaces,
  }),
}));
vi.mock("~/composables/useActiveSpace.ts", async () => {
  const { shallowRef } = await vi.importActual<typeof import("vue")>("vue");
  mocks.activeSpace = shallowRef(null);

  return {
    default: () => mocks.activeSpace,
  };
});
vi.mock("~/composables/useBreakpoints.ts", () => ({
  default: () => ({
    isMobile: mocks.isMobile,
  }),
}));

const GLOBAL = {
  stubs: {
    ActiveSpace: true,
    CreateSpace: true,
    EmptySpace: true,
    SpacesActions: true,
    SpacesTabList: true,
  },
};

describe("home page", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.fetch.mockResolvedValue({
      ok: true,
    });
    mocks.activeSpace.value = null;
    mocks.user.value = null;
    mocks.spaces.value = [];
    useSelectionStore().reset();
  });

  afterEach(() => {
    document.body.innerHTML = "";
    vi.restoreAllMocks();
  });

  it("does not request spaces for an anonymous visitor", async () => {
    const wrapper = await mountSuspended(HomePage, {
      global: GLOBAL,
    });

    expect(mocks.fetch).not.toHaveBeenCalled();
    expect(wrapper.find("empty-space-stub").exists()).toBe(true);
  });

  it("loads spaces for an authenticated visitor", async () => {
    mocks.user.value = {
      id: "user-id",
    };

    await mountSuspended(HomePage, {
      global: GLOBAL,
    });

    expect(mocks.fetch).toHaveBeenCalledWith(undefined, {
      preferredSpaceId: undefined,
      onError: {
        messageKey: "errors.load_failed",
        type: "error",
      },
    });
  });

  it("keeps the active space mounted while opening and cancelling creation", async () => {
    mocks.user.value = {
      id: "user-id",
    };
    mocks.spaces.value = [
      {
        id: "space-id",
      },
    ];
    mocks.activeSpace.value = {
      id: "space-id",
    };
    const wrapper = await mountSuspended(HomePage, {
      global: GLOBAL,
    });

    const active = wrapper.get("active-space-stub").element;
    const creation = useSpaceCreationStore();
    creation.open();
    await nextTick();
    expect(wrapper.get("active-space-stub").element).toBe(active);
    wrapper.getComponent(CreateSpace).vm.$emit("close");
    await nextTick();
    expect(creation.isOpen).toBe(false);
    expect(wrapper.findComponent(CreateSpace).exists()).toBe(false);
    expect(wrapper.get("active-space-stub").element).toBe(active);
    expect(wrapper.find("active-space-stub").exists()).toBe(true);
  });

  it("renders the active space outside creation mode", async () => {
    mocks.spaces.value = [
      {
        id: "space-id",
      },
    ];
    mocks.activeSpace.value = {
      id: "space-id",
    };

    const wrapper = await mountSuspended(HomePage, {
      global: GLOBAL,
    });

    expect(wrapper.find("active-space-stub").exists()).toBe(true);
    expect(wrapper.find("empty-space-stub").exists()).toBe(false);
  });

  it("clears selection when the active space changes", async () => {
    mocks.activeSpace.value = {
      id: "first-space-id",
    };
    const wrapper = await mountSuspended(HomePage, {
      global: GLOBAL,
    });
    const selectionStore = useSelectionStore();
    selectionStore.activate();
    selectionStore.select("note-id");

    mocks.activeSpace.value = {
      id: "second-space-id",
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
