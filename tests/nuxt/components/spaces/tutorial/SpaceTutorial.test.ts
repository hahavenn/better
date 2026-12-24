/**
 * Tests for spaces.
 *
 * @module-tag spaces
 */
import { mountSuspended } from "@nuxt/test-utils/runtime";
import { flushPromises } from "@vue/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { computed, reactive, shallowRef } from "vue";

import type { UiTutorialStep } from "~/components/ui/Tutorial/types.js";

const TYPE_STEP: UiTutorialStep = {
  description: "Type description",
  id: "type-step",
  target: "type-target",
  title: "Type step",
};

const {
  advanceFromMock,
  clearOfferMock,
  loggerAddMock,
  readOfferMock,
  showToastMock,
  updateSettingsMock,
} = vi.hoisted(() => ({
  advanceFromMock: vi.fn(),
  clearOfferMock: vi.fn(),
  loggerAddMock: vi.fn(),
  readOfferMock: vi.fn(),
  showToastMock: vi.fn(),
  updateSettingsMock: vi.fn(),
}));

const activeSpace = shallowRef<{
  id: string;
  type: "notes";
} | null>({
  id: "space-id",
  type: "notes",
});
const spaces = shallowRef([
  {
    id: "space-id",
    type: "notes" as const,
  },
]);
const spacesStore = {
  isArchive: shallowRef(false),
  archivedSpaces: spaces,
  unarchivedSpaces: spaces,
};
const userSettingsStore = reactive({
  isLoaded: true,
  settings: {
    acknowledgedSpaceTutorials: [] as "notes"[],
  },
  update: updateSettingsMock,
});
const previousActionLogger = globalThis.betterActionLogger;

vi.mock("~/composables/useActiveSpace.js", () => ({
  default: () => computed(() => activeSpace.value),
}));
vi.mock("~/composables/useToast.js", () => ({
  default: () => ({
    show: showToastMock,
  }),
}));
vi.mock("~/stores/spaces/index.js", () => ({
  default: () => spacesStore,
}));
vi.mock("~/stores/userSettings/index.js", () => ({
  default: () => userSettingsStore,
}));
vi.mock("~/utils/spaces/tutorialOffer.js", () => ({
  default: {
    clear: clearOfferMock,
    read: readOfferMock,
  },
}));
vi.mock("~/components/spaces/tutorial/_.js", () => ({
  default: {
    notes: {
      emits: [
        "advance",
        "update:steps",
      ],
      mounted(this: {
        $emit: (event: "update:steps", steps: UiTutorialStep[]) => void;
      }) {
        this.$emit("update:steps", [
          TYPE_STEP,
        ]);
      },
      name: "TutorialProviderStub",
      props: [
        "steps",
      ],
      template: '<div data-testid="tutorial-provider" />',
    },
  },
}));
vi.mock("~/components/ui/ActionPrompt/UiActionPrompt.vue", () => ({
  default: {
    emits: [
      "primary",
      "secondary",
      "update:modelValue",
    ],
    name: "UiActionPromptStub",
    props: [
      "label",
      "modelValue",
      "pendingAction",
    ],
    template: `
      <section v-if="modelValue" :aria-label="label">
        <slot />
        <button type="button" @click="$emit('primary')"><slot name="primary" /></button>
        <button type="button" @click="$emit('secondary')"><slot name="secondary" /></button>
      </section>
    `,
  },
}));
vi.mock("~/components/ui/Tutorial/UiTutorial.vue", () => ({
  default: {
    emits: [
      "close",
      "complete",
      "error",
      "update:modelValue",
    ],
    methods: {
      advanceFrom: advanceFromMock,
    },
    name: "UiTutorialStub",
    props: [
      "modelValue",
      "steps",
    ],
    template: '<div data-testid="ui-tutorial" />',
  },
}));

import tutorialProviders from "~/components/spaces/tutorial/_.js";

import SpaceTutorial from "~/components/spaces/tutorial/SpaceTutorial.vue";

const registeredProvider = tutorialProviders.notes;

describe("SpaceTutorial", () => {
  beforeEach(() => {
    if (registeredProvider) {
      tutorialProviders.notes = registeredProvider;
    }
    activeSpace.value = {
      id: "space-id",
      type: "notes",
    };
    spaces.value = [
      {
        id: "space-id",
        type: "notes",
      },
    ];
    userSettingsStore.isLoaded = true;
    userSettingsStore.settings.acknowledgedSpaceTutorials = [];
    advanceFromMock.mockReset();
    clearOfferMock.mockReset();
    loggerAddMock.mockReset();
    readOfferMock.mockReset().mockReturnValue({
      spaceId: "space-id",
      type: "notes",
    });
    showToastMock.mockReset();
    updateSettingsMock.mockReset().mockResolvedValue(true);
    globalThis.betterActionLogger = {
      add: loggerAddMock,
      disable: vi.fn(),
      enable: vi.fn(),
      getActions: () => [],
      isEnabled: () => false,
    };
  });

  afterEach(() => {
    if (registeredProvider) {
      tutorialProviders.notes = registeredProvider;
    }
    if (previousActionLogger) {
      globalThis.betterActionLogger = previousActionLogger;
    } else {
      Reflect.deleteProperty(globalThis, "betterActionLogger");
    }
  });

  it("discards an offer and refuses manual start when the type has no provider", async () => {
    Reflect.deleteProperty(tutorialProviders, "notes");
    const wrapper = await mountSuspended(SpaceTutorial);
    await flushPromises();
    expect(wrapper.find('[aria-label="Tutorial offer"]').exists()).toBe(false);
    expect(clearOfferMock).toHaveBeenCalled();
    await wrapper.vm.startTutorial();
    expect(
      wrapper
        .getComponent({
          name: "UiTutorialStub",
        })
        .props("modelValue"),
    ).toBe(false);
    expect(updateSettingsMock).not.toHaveBeenCalled();
    expect(showToastMock).not.toHaveBeenCalled();
    wrapper.unmount();
  });

  it("accepts a matching offer, acknowledges its type and starts the composed tutorial", async () => {
    const wrapper = await mountSuspended(SpaceTutorial);
    await flushPromises();

    expect(wrapper.get('[aria-label="Tutorial offer"]').text()).toContain(
      "Would you like a quick tour?",
    );
    await wrapper.get("button").trigger("click");
    await flushPromises();

    expect(clearOfferMock).toHaveBeenCalledOnce();
    expect(updateSettingsMock).toHaveBeenCalledWith(
      "acknowledgedSpaceTutorials",
      [
        "notes",
      ],
    );
    expect(loggerAddMock.mock.calls).toEqual([
      [
        "space.tutorial.offer.accept",
      ],
      [
        "space.tutorial.start",
      ],
    ]);
    expect(
      wrapper
        .getComponent({
          name: "UiTutorialStub",
        })
        .props("modelValue"),
    ).toBe(true);
    expect(
      wrapper
        .getComponent({
          name: "UiTutorialStub",
        })
        .props("steps"),
    ).toMatchObject([
      TYPE_STEP,
      {
        id: "space-menu",
      },
      {
        id: "space-create",
        nextAction: "none",
        optional: true,
      },
    ]);
  });

  it("declines the offer without starting and does not offer an acknowledged type", async () => {
    const wrapper = await mountSuspended(SpaceTutorial);
    await flushPromises();

    await wrapper.findAll("button")[1]?.trigger("click");
    await flushPromises();

    expect(updateSettingsMock).toHaveBeenCalledWith(
      "acknowledgedSpaceTutorials",
      [
        "notes",
      ],
    );
    expect(
      wrapper
        .getComponent({
          name: "UiTutorialStub",
        })
        .props("modelValue"),
    ).toBe(false);
    expect(loggerAddMock).toHaveBeenCalledWith("space.tutorial.offer.decline");

    wrapper.unmount();
    userSettingsStore.settings.acknowledgedSpaceTutorials = [
      "notes",
    ];
    const acknowledgedWrapper = await mountSuspended(SpaceTutorial);
    await flushPromises();

    expect(
      acknowledgedWrapper.find('[aria-label="Tutorial offer"]').exists(),
    ).toBe(false);
    expect(clearOfferMock).toHaveBeenCalled();
  });

  it("omits creation and the switcher when browsing a single archived space", async () => {
    readOfferMock.mockReturnValue(null);
    spacesStore.isArchive.value = true;
    const wrapper = await mountSuspended(SpaceTutorial);
    try {
      await flushPromises();
      await wrapper.vm.startTutorial();
      const tutorial = wrapper.getComponent({
        name: "UiTutorialStub",
      });
      expect(
        tutorial.props("steps").map((step: UiTutorialStep) => step.id),
      ).toEqual([
        "type-step",
        "space-menu",
      ]);
    } finally {
      wrapper.unmount();
      spacesStore.isArchive.value = false;
    }
  });

  it("starts manually, adds common steps and forwards provider confirmations", async () => {
    readOfferMock.mockReturnValue(null);
    spaces.value = [
      {
        id: "space-id",
        type: "notes",
      },
      {
        id: "other-space-id",
        type: "notes",
      },
    ];
    const wrapper = await mountSuspended(SpaceTutorial);
    await flushPromises();

    await wrapper.vm.startTutorial();
    const tutorial = wrapper.getComponent({
      name: "UiTutorialStub",
    });
    expect(tutorial.props("modelValue")).toBe(true);
    expect(
      tutorial.props("steps").map((step: UiTutorialStep) => step.id),
    ).toEqual([
      "type-step",
      "space-menu",
      "space-switcher",
      "space-create",
    ]);

    wrapper
      .getComponent({
        name: "TutorialProviderStub",
      })
      .vm.$emit("advance", "type-step");
    expect(advanceFromMock).toHaveBeenCalledWith("type-step");
  });

  it("shows a safe toast when the engine reports a configuration error", async () => {
    readOfferMock.mockReturnValue(null);
    const wrapper = await mountSuspended(SpaceTutorial);

    wrapper
      .getComponent({
        name: "UiTutorialStub",
      })
      .vm.$emit("error", {
        stepId: "missing-step",
        target: "missing-target",
      });

    expect(showToastMock).toHaveBeenCalledWith({
      description:
        "The tutorial could not continue. Please contact the administrator.",
      type: "error",
    });
  });
});
