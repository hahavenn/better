import { mockNuxtImport, mountSuspended } from "@nuxt/test-utils/runtime";
import { beforeEach, describe, expect, it, vi } from "vitest";

import HomePage from "~/pages/index.vue";

const mocks = vi.hoisted(() => ({
  activeWorkspace: {
    __v_isRef: true,
    value: null as {
      id: string;
    } | null,
  },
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
vi.mock("~/composables/useActiveWorkspace.ts", () => ({
  default: () => mocks.activeWorkspace,
}));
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
});
