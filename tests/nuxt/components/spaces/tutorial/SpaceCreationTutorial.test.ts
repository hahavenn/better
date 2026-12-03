/**
 * Tests for the account-owned space creation tutorial.
 *
 * @module-tag spaces
 * @module-tag settings
 */
import { mockNuxtImport, mountSuspended } from "@nuxt/test-utils/runtime";
import { flushPromises } from "@vue/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { reactive, shallowRef } from "vue";

import type { UiTutorialStep } from "~/components/ui/Tutorial/types.js";

import { SPACE_CREATION_TUTORIAL_TARGETS as TARGETS } from "~/constants/spaces/tutorialTargets/creation.js";

const { advanceMock, fetchMock, leaveMock, logMock, toastMock, updateMock } =
  vi.hoisted(() => ({
    advanceMock: vi.fn(),
    fetchMock: vi.fn(),
    leaveMock: vi.fn(),
    logMock: vi.fn(),
    toastMock: vi.fn(),
    updateMock: vi.fn(),
  }));
const user = shallowRef<{
  id: string;
} | null>({
  id: "owner",
});
const loggedIn = shallowRef(true);
const requests = reactive({
  isBlocked: false,
});
const settings = reactive({
  isLoaded: true,
  isLoading: false,
  isSaving: false,
  settings: {
    acknowledgedSpaceCreationTutorial: false,
    acknowledgedSpaceTutorials: [
      "notes",
    ],
  },
  fetchSettings: fetchMock,
  update: updateMock,
});
const cleanups: (() => void)[] = [];
const previousLogger = globalThis.betterActionLogger;

mockNuxtImport("useUserSession", () => () => ({
  user,
  loggedIn,
}));
mockNuxtImport("onBeforeRouteLeave", () => leaveMock);
vi.mock("~/stores/requests.js", () => ({
  default: () => requests,
}));
vi.mock("~/stores/userSettings/index.js", () => ({
  default: () => settings,
}));
vi.mock("~/composables/useToast.js", () => ({
  default: () => ({
    show: toastMock,
  }),
}));
vi.mock("~/components/ui/ActionPrompt/UiActionPrompt.vue", () => ({
  default: {
    name: "OfferStub",
    props: [
      "modelValue",
      "label",
      "pendingAction",
      "primaryDisabled",
      "secondaryDisabled",
    ],
    emits: [
      "primary",
      "secondary",
      "update:modelValue",
    ],
    template: `<section v-if="modelValue" :aria-label="label"><slot /><button :disabled="primaryDisabled || pendingAction !== null" @click="$emit('primary')"><slot name="primary" /></button><button :disabled="secondaryDisabled || pendingAction !== null" @click="$emit('secondary')"><slot name="secondary" /></button></section>`,
  },
}));
vi.mock("~/components/ui/Tutorial/UiTutorial.vue", () => ({
  default: {
    name: "TutorialStub",
    props: [
      "modelValue",
      "steps",
    ],
    emits: [
      "close",
      "complete",
      "error",
      "update:modelValue",
    ],
    methods: {
      advanceFrom: advanceMock,
    },
    template: "<div />",
  },
}));

import SpaceCreationTutorial from "~/components/spaces/tutorial/SpaceCreationTutorial.vue";

async function mountTutorial(
  props: { spaceType?: "notes" | null; pending?: boolean } = {},
) {
  const wrapper = await mountSuspended(SpaceCreationTutorial, {
    props: {
      spaceType: null,
      ...props,
    },
  });
  cleanups.push(() => wrapper.unmount());
  await flushPromises();
  return wrapper;
}
function deferred() {
  let resolve: (value: boolean) => void = () => undefined;
  const promise = new Promise<boolean>((done) => {
    resolve = done;
  });
  return {
    promise,
    resolve,
  };
}

beforeEach(() => {
  vi.clearAllMocks();
  user.value = {
    id: "owner",
  };
  loggedIn.value = true;
  requests.isBlocked = false;
  settings.isLoaded = true;
  settings.isLoading = false;
  settings.isSaving = false;
  settings.settings.acknowledgedSpaceCreationTutorial = false;
  settings.settings.acknowledgedSpaceTutorials = [
    "notes",
  ];
  fetchMock.mockResolvedValue(true);
  updateMock.mockImplementation(() => {
    settings.settings.acknowledgedSpaceCreationTutorial = true;
    return Promise.resolve(true);
  });
  globalThis.betterActionLogger = {
    add: logMock,
    disable: vi.fn(),
    enable: vi.fn(),
    getActions: () => [],
    isEnabled: () => false,
  };
});
afterEach(() => {
  for (const cleanup of cleanups.splice(0)) {
    cleanup();
  }
  if (previousLogger) {
    globalThis.betterActionLogger = previousLogger;
  } else {
    Reflect.deleteProperty(globalThis, "betterActionLogger");
  }
});

describe("SpaceCreationTutorial", () => {
  it("waits for account settings and offers independently of type acknowledgements", async () => {
    settings.isLoaded = false;
    const wrapper = await mountTutorial();
    expect(wrapper.find("section").exists()).toBe(false);
    settings.isLoaded = true;
    await flushPromises();
    expect(wrapper.get("section").text()).toContain(
      "Let's create your first space",
    );
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("acknowledges acceptance before opening six informational steps", async () => {
    const saving = deferred();
    updateMock.mockReturnValue(saving.promise);
    const wrapper = await mountTutorial();
    await wrapper.get("section button").trigger("click");
    const tutorial = wrapper.getComponent({
      name: "TutorialStub",
    });
    expect(tutorial.props("modelValue")).toBe(false);
    expect(
      wrapper
        .getComponent({
          name: "OfferStub",
        })
        .props("pendingAction"),
    ).toBe("primary");
    await wrapper.get("section button").trigger("click");
    expect(updateMock).toHaveBeenCalledOnce();
    expect(updateMock).toHaveBeenCalledWith(
      "acknowledgedSpaceCreationTutorial",
      true,
    );
    saving.resolve(true);
    await flushPromises();
    expect(tutorial.props("modelValue")).toBe(true);
    const steps: UiTutorialStep[] = tutorial.props("steps");
    expect(steps.map((step) => step.id)).toEqual([
      TARGETS.INTRO,
      TARGETS.DETAILS,
      TARGETS.BASE_SETTINGS,
      TARGETS.TYPE,
      TARGETS.SETTINGS,
      TARGETS.CREATE,
    ]);
    expect(steps.every((step) => step.nextAction === "none")).toBe(true);
    expect(steps[3]).toMatchObject({
      nextDisabled: true,
    });
    expect(steps[4]).toMatchObject({
      optional: true,
    });
    expect(logMock.mock.calls).toEqual([
      [
        "space.creation.tutorial.offer.accept",
      ],
      [
        "space.creation.tutorial.start",
      ],
    ]);
  });

  it("declines persistently and can restart manually without another write", async () => {
    const wrapper = await mountTutorial();
    await wrapper.get("section").findAll("button")[1]?.trigger("click");
    await flushPromises();
    expect(wrapper.find("section").exists()).toBe(false);
    const tutorial = wrapper.getComponent({
      name: "TutorialStub",
    });
    expect(tutorial.props("modelValue")).toBe(false);
    await wrapper
      .get('[data-action-log="space.creation.tutorial.start"]')
      .trigger("click");
    await flushPromises();
    expect(tutorial.props("modelValue")).toBe(true);
    expect(updateMock).toHaveBeenCalledOnce();
    expect(logMock).toHaveBeenCalledWith(
      "space.creation.tutorial.offer.decline",
    );
  });

  it("keeps an unsuccessful offer available for retry", async () => {
    updateMock.mockResolvedValueOnce(false);
    const wrapper = await mountTutorial();
    await wrapper.get("section button").trigger("click");
    await flushPromises();
    expect(
      wrapper
        .getComponent({
          name: "TutorialStub",
        })
        .props("modelValue"),
    ).toBe(false);
    expect(
      wrapper
        .getComponent({
          name: "OfferStub",
        })
        .props("pendingAction"),
    ).toBeNull();
    expect(wrapper.find("section").exists()).toBe(true);
    await wrapper.get("section button").trigger("click");
    await flushPromises();
    expect(
      wrapper
        .getComponent({
          name: "TutorialStub",
        })
        .props("modelValue"),
    ).toBe(true);
  });

  it("fetches unloaded settings before a manual start and stops on load failure", async () => {
    settings.isLoaded = false;
    fetchMock.mockResolvedValueOnce(false);
    const wrapper = await mountTutorial();
    const start = wrapper.get(
      '[data-action-log="space.creation.tutorial.start"]',
    );
    await start.trigger("click");
    await flushPromises();
    expect(updateMock).not.toHaveBeenCalled();
    expect(
      wrapper
        .getComponent({
          name: "TutorialStub",
        })
        .props("modelValue"),
    ).toBe(false);
    fetchMock.mockImplementationOnce(() => {
      settings.isLoaded = true;
      return Promise.resolve(true);
    });
    await start.trigger("click");
    await flushPromises();
    expect(updateMock).toHaveBeenCalledOnce();
    expect(
      wrapper
        .getComponent({
          name: "TutorialStub",
        })
        .props("modelValue"),
    ).toBe(true);
  });

  it("allows a preselected type and forwards a real type selection", async () => {
    settings.settings.acknowledgedSpaceCreationTutorial = true;
    const wrapper = await mountTutorial({
      spaceType: "notes",
    });
    expect(wrapper.find("section").exists()).toBe(false);
    await wrapper.get("button").trigger("click");
    await flushPromises();
    const tutorial = wrapper.getComponent({
      name: "TutorialStub",
    });
    expect(tutorial.props("steps")[3]).toMatchObject({
      nextDisabled: false,
    });
    await wrapper.setProps({
      spaceType: null,
    });
    expect(tutorial.props("steps")[3]).toMatchObject({
      nextDisabled: true,
    });
    await wrapper.setProps({
      spaceType: "notes",
    });
    expect(advanceMock).toHaveBeenCalledWith(TARGETS.TYPE);
    expect(updateMock).not.toHaveBeenCalled();
    tutorial.vm.$emit("complete");
    tutorial.vm.$emit("close");
    tutorial.vm.$emit("error");
    expect(logMock).toHaveBeenCalledWith("space.creation.tutorial.complete");
    expect(logMock).toHaveBeenCalledWith("space.creation.tutorial.close");
    expect(toastMock).toHaveBeenCalledWith({
      type: "error",
      description:
        "The tutorial could not continue. Please contact the administrator.",
    });
  });

  it.each([
    "route leave",
    "unmount",
    "logout",
    "account change",
    "request boundary",
    "settings reset",
    "creation starts",
  ])("ignores a late acknowledgement after %s", async (boundary) => {
    const saving = deferred();
    updateMock.mockReturnValue(saving.promise);
    const wrapper = await mountTutorial();
    await wrapper.get("section button").trigger("click");
    const tutorial = wrapper.getComponent({
      name: "TutorialStub",
    });
    if (boundary === "route leave") {
      leaveMock.mock.calls[0]?.[0]();
    } else if (boundary === "unmount") {
      wrapper.unmount();
    } else if (boundary === "logout") {
      loggedIn.value = false;
    } else if (boundary === "account change") {
      user.value = {
        id: "other",
      };
    } else if (boundary === "request boundary") {
      requests.isBlocked = true;
    } else if (boundary === "settings reset") {
      settings.isLoaded = false;
    } else {
      await wrapper.setProps({
        pending: true,
      });
    }
    saving.resolve(true);
    await flushPromises();
    expect(tutorial.props("modelValue")).toBe(false);
    expect(logMock).not.toHaveBeenCalledWith("space.creation.tutorial.start");
    if (boundary !== "unmount") {
      expect(wrapper.find("section").exists()).toBe(false);
    }
  });

  it("closes an active run at the request boundary and blocks further starts", async () => {
    const wrapper = await mountTutorial();
    await wrapper.get("section button").trigger("click");
    await flushPromises();
    const tutorial = wrapper.getComponent({
      name: "TutorialStub",
    });
    expect(tutorial.props("modelValue")).toBe(true);
    requests.isBlocked = true;
    await flushPromises();
    expect(tutorial.props("modelValue")).toBe(false);
    expect(wrapper.get("button").attributes("disabled")).toBeDefined();
  });
});
