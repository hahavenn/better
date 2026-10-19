import { mockNuxtImport, mountSuspended } from "@nuxt/test-utils/runtime";
import { flushPromises } from "@vue/test-utils";
import { beforeEach, describe, expect, it, vi } from "vitest";

import PATHS from "~/constants/app/paths.js";

import CreateWorkspace from "~/components/workspaces/CreateWorkspace.vue";
import CreatePage from "~/pages/create.vue";

const { navigateToMock } = vi.hoisted(() => ({
  navigateToMock: vi.fn(),
}));

mockNuxtImport("navigateTo", () => navigateToMock);
mockNuxtImport("useLocalePath", () => () => (path: string) => `/en${path}`);

const GLOBAL = {
  stubs: {
    CreateWorkspace: {
      emits: [
        "created",
      ],
      template: '<form data-testid="create-workspace" />',
    },
  },
};

describe("create page", () => {
  beforeEach(() => {
    navigateToMock.mockReset().mockResolvedValue(undefined);
  });

  it("renders the creation form without navigating", async () => {
    const wrapper = await mountSuspended(CreatePage, {
      global: GLOBAL,
    });

    expect(
      wrapper.get('[data-testid="create-workspace"]').element.tagName,
    ).toBe("FORM");
    expect(
      wrapper.find('[data-action-log="workspace.create.back"]').exists(),
    ).toBe(false);
    expect(navigateToMock).not.toHaveBeenCalled();
  });

  it("returns to the localized home page after creation", async () => {
    const wrapper = await mountSuspended(CreatePage, {
      global: GLOBAL,
    });

    wrapper.getComponent(CreateWorkspace).vm.$emit("created");
    await flushPromises();

    expect(navigateToMock).toHaveBeenCalledWith(`/en${PATHS.HOME}`);
  });
});
