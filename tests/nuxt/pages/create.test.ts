import { mockNuxtImport, mountSuspended } from "@nuxt/test-utils/runtime";
import { flushPromises } from "@vue/test-utils";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { markRaw, reactive } from "vue";

import PATHS from "~/constants/app/paths.js";

import CreateWorkspace from "~/components/workspaces/CreateWorkspace.vue";
import CreatePage from "~/pages/create.vue";

const {
  creationState,
  navigateToMock,
  postActionComponent,
  preset,
  resetMock,
  route,
} = vi.hoisted(() => ({
  creationState: {
    postAction: {
      __v_isRef: true,
      value: null as null | {
        data: unknown;
        type: string;
      },
    },
  },
  navigateToMock: vi.fn(),
  postActionComponent: {
    emits: [
      "completed",
    ],
    name: "TestWorkspaceCreationPostAction",
    props: [
      "data",
      "workspaceId",
    ],
    template: '<div data-testid="post-action" />',
  },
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
  default: () =>
    reactive({
      postAction: creationState.postAction,
      preset: markRaw(preset),
      reset: resetMock,
    }),
}));
vi.mock("~/components/workspaces/creation/_.js", () => ({
  default: {
    notes: postActionComponent,
  },
}));

const GLOBAL = {
  stubs: {
    CreateWorkspace: {
      emits: [
        "created",
      ],
      props: [
        "initialType",
        "postCreatePending",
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
    creationState.postAction.value = null;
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

    wrapper.getComponent(CreateWorkspace).vm.$emit("created", {
      id: "workspace-id",
      type: "notes",
    });
    await flushPromises();

    expect(resetMock).toHaveBeenCalledOnce();
    expect(navigateToMock).toHaveBeenCalledWith(`/en${PATHS.HOME}`);
  });

  it("runs a registered type-owned action before navigating", async () => {
    const data = {
      action: "test",
    };
    creationState.postAction.value = {
      data,
      type: "notes",
    };
    const wrapper = await mountSuspended(CreatePage, {
      global: GLOBAL,
    });

    wrapper.getComponent(CreateWorkspace).vm.$emit("created", {
      id: "target-id",
      type: "notes",
    });
    await flushPromises();

    const action = wrapper.getComponent({
      name: "TestWorkspaceCreationPostAction",
    });
    expect(action.props()).toMatchObject({
      data,
      workspaceId: "target-id",
    });
    expect(
      wrapper.getComponent(CreateWorkspace).props("postCreatePending"),
    ).toBe(true);
    expect(resetMock).not.toHaveBeenCalled();
    expect(navigateToMock).not.toHaveBeenCalled();

    action.vm.$emit("completed", false);
    await flushPromises();

    expect(resetMock).toHaveBeenCalledOnce();
    expect(navigateToMock).toHaveBeenCalledWith(`/en${PATHS.HOME}`);
  });

  it("does not navigate when the registered action reports a ended session", async () => {
    creationState.postAction.value = {
      data: {
        action: "test",
      },
      type: "notes",
    };
    const wrapper = await mountSuspended(CreatePage, {
      global: GLOBAL,
    });

    wrapper.getComponent(CreateWorkspace).vm.$emit("created", {
      id: "target-id",
      type: "notes",
    });
    await flushPromises();

    wrapper
      .getComponent({
        name: "TestWorkspaceCreationPostAction",
      })
      .vm.$emit("completed", true);
    await flushPromises();

    expect(resetMock).toHaveBeenCalledOnce();
    expect(navigateToMock).not.toHaveBeenCalled();
  });

  it("skips an action when another workspace type is created", async () => {
    creationState.postAction.value = {
      data: {
        action: "test",
      },
      type: "notes",
    };
    const wrapper = await mountSuspended(CreatePage, {
      global: GLOBAL,
    });

    wrapper.getComponent(CreateWorkspace).vm.$emit("created", {
      id: "target-id",
      type: "other",
    });
    await flushPromises();

    expect(wrapper.find('[data-testid="post-action"]').exists()).toBe(false);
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
