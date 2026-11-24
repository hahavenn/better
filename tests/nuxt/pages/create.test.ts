/**
 * Tests for spaces.
 *
 * @module-tag spaces
 */
import { mockNuxtImport, mountSuspended } from "@nuxt/test-utils/runtime";
import { flushPromises } from "@vue/test-utils";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { markRaw, reactive } from "vue";

import PATHS from "~/constants/app/paths.js";

import CreateSpace from "~/components/spaces/CreateSpace.vue";
import UiLinkButton from "~/components/ui/Button/UiLinkButton.vue";
import CreatePage from "~/pages/create.vue";

const {
  creationState,
  navigateToMock,
  postActionComponent,
  preset,
  resetMock,
  route,
  tutorialOfferClearMock,
  tutorialOfferWriteMock,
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
    name: "TestSpaceCreationPostAction",
    props: [
      "data",
      "spaceId",
    ],
    template: '<div data-testid="post-action" />',
  },
  preset: {
    type: "notes",
    values: [],
  },
  resetMock: vi.fn(),
  route: {
    matched: [],
    query: {} as Record<string, string | string[] | undefined>,
  },
  tutorialOfferClearMock: vi.fn(),
  tutorialOfferWriteMock: vi.fn(),
}));

mockNuxtImport("navigateTo", () => navigateToMock);
mockNuxtImport("useLocalePath", () => () => (path: string) => `/en${path}`);
mockNuxtImport("useRoute", () => () => route);

vi.mock("~/stores/spaces/creation.js", () => ({
  default: () =>
    reactive({
      postAction: creationState.postAction,
      preset: markRaw(preset),
      reset: resetMock,
    }),
}));
vi.mock("~/components/spaces/creation/_.js", () => ({
  default: {
    notes: postActionComponent,
  },
}));
vi.mock("~/utils/spaces/tutorialOffer.js", () => ({
  default: {
    clear: tutorialOfferClearMock,
    write: tutorialOfferWriteMock,
  },
}));

const GLOBAL = {
  stubs: {
    CreateSpace: {
      emits: [
        "created",
      ],
      props: [
        "initialType",
        "postCreatePending",
        "preset",
      ],
      template: '<form data-testid="create-space" />',
    },
  },
};

describe("create page", () => {
  beforeEach(() => {
    navigateToMock.mockReset().mockResolvedValue(undefined);
    resetMock.mockReset();
    tutorialOfferClearMock.mockReset();
    tutorialOfferWriteMock.mockReset();
    route.query = {};
    creationState.postAction.value = null;
  });

  it("renders the creation form with a Back link to the localized home page", async () => {
    const wrapper = await mountSuspended(CreatePage, {
      global: GLOBAL,
    });

    const backLink = wrapper.getComponent(UiLinkButton);

    expect(wrapper.get('[data-testid="create-space"]').element.tagName).toBe(
      "FORM",
    );
    expect(backLink.attributes("data-action-log")).toBe("space.create.back");
    expect(backLink.props()).toMatchObject({
      icon: {
        icon: "arrow_back",
      },
      noBackground: true,
      noBorder: true,
      to: `/en${PATHS.HOME}`,
    });
    expect(backLink.text()).toBe("Back");
    expect(wrapper.getComponent(CreateSpace).props("preset")).toBe(preset);
    expect(wrapper.getComponent(CreateSpace).props("initialType")).toBe(null);
    expect(navigateToMock).not.toHaveBeenCalled();
  });

  it("passes a valid query type as the initial type", async () => {
    route.query = {
      type: "notes",
    };

    const wrapper = await mountSuspended(CreatePage, {
      global: GLOBAL,
    });

    expect(wrapper.getComponent(CreateSpace).props("initialType")).toBe(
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

    expect(wrapper.getComponent(CreateSpace).props("initialType")).toBe(null);
  });

  it("returns to the localized home page after creation", async () => {
    const wrapper = await mountSuspended(CreatePage, {
      global: GLOBAL,
    });

    wrapper.getComponent(CreateSpace).vm.$emit("created", {
      id: "space-id",
      type: "notes",
    });
    await flushPromises();

    expect(resetMock).toHaveBeenCalledOnce();
    expect(tutorialOfferWriteMock).toHaveBeenCalledWith({
      spaceId: "space-id",
      type: "notes",
    });
    expect(navigateToMock).toHaveBeenCalledWith(`/en${PATHS.HOME}`);
  });

  it("clears the tutorial offer when navigation is cancelled", async () => {
    navigateToMock.mockResolvedValue(false);
    const wrapper = await mountSuspended(CreatePage, {
      global: GLOBAL,
    });

    wrapper.getComponent(CreateSpace).vm.$emit("created", {
      id: "space-id",
      type: "notes",
    });
    await flushPromises();

    expect(tutorialOfferWriteMock).toHaveBeenCalledWith({
      spaceId: "space-id",
      type: "notes",
    });
    expect(tutorialOfferClearMock).toHaveBeenCalledOnce();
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

    wrapper.getComponent(CreateSpace).vm.$emit("created", {
      id: "target-id",
      type: "notes",
    });
    await flushPromises();

    const action = wrapper.getComponent({
      name: "TestSpaceCreationPostAction",
    });
    expect(action.props()).toMatchObject({
      data,
      spaceId: "target-id",
    });
    expect(wrapper.getComponent(CreateSpace).props("postCreatePending")).toBe(
      true,
    );
    expect(resetMock).not.toHaveBeenCalled();
    expect(navigateToMock).not.toHaveBeenCalled();

    action.vm.$emit("completed", false);
    await flushPromises();

    expect(resetMock).toHaveBeenCalledOnce();
    expect(navigateToMock).toHaveBeenCalledWith(`/en${PATHS.HOME}`);
  });

  it("does not navigate when the registered action reports a ended session", {
    tags: [
      "auth",
    ],
  }, async () => {
    creationState.postAction.value = {
      data: {
        action: "test",
      },
      type: "notes",
    };
    const wrapper = await mountSuspended(CreatePage, {
      global: GLOBAL,
    });

    wrapper.getComponent(CreateSpace).vm.$emit("created", {
      id: "target-id",
      type: "notes",
    });
    await flushPromises();

    wrapper
      .getComponent({
        name: "TestSpaceCreationPostAction",
      })
      .vm.$emit("completed", true);
    await flushPromises();

    expect(resetMock).toHaveBeenCalledOnce();
    expect(tutorialOfferWriteMock).not.toHaveBeenCalled();
    expect(navigateToMock).not.toHaveBeenCalled();
  });

  it("skips an action when another space type is created", async () => {
    creationState.postAction.value = {
      data: {
        action: "test",
      },
      type: "notes",
    };
    const wrapper = await mountSuspended(CreatePage, {
      global: GLOBAL,
    });

    wrapper.getComponent(CreateSpace).vm.$emit("created", {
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
