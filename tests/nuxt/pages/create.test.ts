import { mockNuxtImport, mountSuspended } from "@nuxt/test-utils/runtime";
import { flushPromises } from "@vue/test-utils";
import { beforeEach, describe, expect, it, vi } from "vitest";

import PATHS from "~/constants/app/paths.js";

import CreateWorkspace from "~/components/workspaces/CreateWorkspace.vue";
import CreatePage from "~/pages/create.vue";

const { navigateToMock, preset, resetMock, route } = vi.hoisted(() => ({
  navigateToMock: vi.fn(),
  preset: {
    type: "notes",
    values: [],
  },
  resetMock: vi.fn(),
  route: {
    query: {} as Record<string, string | string[] | undefined>,
  },
}));

mockNuxtImport("navigateTo", () => navigateToMock);
mockNuxtImport("useLocalePath", () => () => (path: string) => `/en${path}`);
mockNuxtImport("useRoute", () => () => route);

vi.mock("~/stores/workspaces/creation.js", () => ({
  default: () => ({
    preset,
    reset: resetMock,
  }),
}));

const GLOBAL = {
  stubs: {
    CreateWorkspace: {
      emits: [
        "created",
      ],
      props: [
        "initialType",
        "preset",
      ],
      template: '<form data-testid="create-workspace" />',
    },
  },
};

describe("create page", () => {
  beforeEach(() => {
    navigateToMock.mockReset().mockResolvedValue(undefined);
    resetMock.mockReset();
    route.query = {};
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
    expect(wrapper.getComponent(CreateWorkspace).props("preset")).toBe(preset);
    expect(wrapper.getComponent(CreateWorkspace).props("initialType")).toBe(
      null,
    );
    expect(navigateToMock).not.toHaveBeenCalled();
  });

  it("passes a valid query type as the initial type", async () => {
    route.query = {
      type: "notes",
    };

    const wrapper = await mountSuspended(CreatePage, {
      global: GLOBAL,
    });

    expect(wrapper.getComponent(CreateWorkspace).props("initialType")).toBe(
      "notes",
    );
  });

  it.each([
    [
      "unknown",
      "unknown",
    ],
    [
      "array",
      [
        "notes",
      ],
    ],
  ])("ignores an %s query type", async (_name, type) => {
    route.query = {
      type,
    };

    const wrapper = await mountSuspended(CreatePage, {
      global: GLOBAL,
    });

    expect(wrapper.getComponent(CreateWorkspace).props("initialType")).toBe(
      null,
    );
  });

  it("returns to the localized home page after creation", async () => {
    const wrapper = await mountSuspended(CreatePage, {
      global: GLOBAL,
    });

    wrapper.getComponent(CreateWorkspace).vm.$emit("created");
    await flushPromises();

    expect(resetMock).toHaveBeenCalledOnce();
    expect(navigateToMock).toHaveBeenCalledWith(`/en${PATHS.HOME}`);
  });

  it("clears the temporary preset when leaving without creation", async () => {
    const wrapper = await mountSuspended(CreatePage, {
      global: GLOBAL,
    });

    wrapper.unmount();

    expect(resetMock).toHaveBeenCalledOnce();
    expect(navigateToMock).not.toHaveBeenCalled();
  });
});
