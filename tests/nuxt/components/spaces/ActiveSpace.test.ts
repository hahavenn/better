/**
 * Tests for spaces.
 *
 * @module-tag spaces
 */

import { mountSuspended } from "@nuxt/test-utils/runtime";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { computed, nextTick, shallowRef } from "vue";

import themePalette from "~~/tests/nuxt/helpers/themePalette.js";

import useContextModeStore from "~/stores/contextMode.js";

import UiButton from "~/components/ui/Button/UiButton.vue";
import UiCheckbox from "~/components/ui/Checkbox/UiCheckbox.vue";
import UiDivider from "~/components/ui/Divider/UiDivider.vue";
import UiEditableField from "~/components/ui/EditableField/UiEditableField.vue";
import UiIcon from "~/components/ui/Icon/UiIcon.vue";
import CurrentPasswordConfirmDialog from "~/components/user/CurrentPasswordConfirmDialog.vue";

const activeSpace = shallowRef<Space | null>(null);
const isDesktop = shallowRef(true);
const isMobile = shallowRef(false);
const isFeatureDeleteActive = shallowRef(false);
const isSelectionActive = shallowRef(false);
const isRegionLoading = shallowRef(false);
const selectionSupportsDelete = shallowRef(false);
const previousActionLogger = globalThis.betterActionLogger;

const duplicateMock = vi.fn();
const fetchMock = vi.fn();
const fetchFullMock = vi.fn();
const removeMock = vi.fn();
const setActiveMock = vi.fn();
const showToastMock = vi.fn();
const featureDeleteActionMock = vi.fn();
const selectionDeleteActionMock = vi.fn();
const trackMock = vi.fn(async (operation: () => Promise<unknown>) => {
  isRegionLoading.value = true;
  try {
    return await operation();
  } finally {
    isRegionLoading.value = false;
  }
});
const updateMock = vi.fn();
const updateDeletionProtectionMock = vi.fn();
const actionLoggerAddMock = vi.fn();
const { capabilitiesMock, startTutorialMock } = vi.hoisted(() => ({
  capabilitiesMock: {
    notes: {
      duplicate: true,
    },
    unsupported: {
      duplicate: false,
    },
  },
  startTutorialMock: vi.fn(),
}));

vi.mock("~~/shared/constants/spaces/capabilities.js", () => ({
  SPACE_TYPE_CAPABILITIES: capabilitiesMock,
}));

vi.mock("~/stores/spaces/index.ts", () => ({
  default: () => ({
    duplicate: duplicateMock,
    fetch: fetchMock,
    fetchFull: fetchFullMock,
    remove: removeMock,
    update: updateMock,
    updateDeletionProtection: updateDeletionProtectionMock,
  }),
}));

vi.mock("~/stores/spaces/active.ts", () => ({
  default: () => ({
    setActive: setActiveMock,
  }),
}));

vi.mock("~/composables/useActiveSpace.ts", () => ({
  default: () => computed(() => activeSpace.value),
}));

vi.mock("~/composables/useBreakpoints.ts", () => ({
  default: () => ({
    isDesktop,
    isMobile,
  }),
}));

vi.mock("~/composables/useContainerLoading.ts", () => ({
  default: () => ({
    isLoading: isRegionLoading,
    track: trackMock,
  }),
}));

vi.mock("~/composables/useToast.ts", () => ({
  default: () => ({
    show: showToastMock,
  }),
}));

vi.mock("~/components/shared/DateTimeDisplay/DateTimeDisplay.vue", () => ({
  default: {
    props: [
      "value",
      "relative",
    ],
    template: '<time :datetime="value">{{ value }}</time>',
  },
}));

vi.mock("~/components/spaces/content/_.ts", async () => {
  const { inject, onBeforeUnmount, onMounted } = await import("vue");
  const SelectionActions = await import(
    "~/components/shared/SelectionActions/SelectionActions.vue"
  );
  const { ActiveSpaceDeleteActionRegistrationKey } = await import(
    "~/components/spaces/provideInject.js"
  );

  return {
    default: {
      notes: {
        components: {
          SelectionActions: SelectionActions.default,
        },
        setup() {
          const registerDeleteAction = inject(
            ActiveSpaceDeleteActionRegistrationKey,
            undefined,
          );
          let unregisterDeleteAction: (() => void) | undefined;

          onMounted(() => {
            unregisterDeleteAction = registerDeleteAction?.(() => {
              if (!isFeatureDeleteActive.value) {
                return false;
              }

              featureDeleteActionMock();
              return true;
            });
          });
          onBeforeUnmount(() => {
            unregisterDeleteAction?.();
          });

          return {
            isSelectionActive,
            selectionDeleteActionMock,
            selectionSupportsDelete,
          };
        },
        template: `
          <div data-testid="space-content">
            Content
            <SelectionActions
              v-if="isSelectionActive"
              :delete-action="selectionSupportsDelete ? selectionDeleteActionMock : undefined"
              reset-action-log="entity.selection.reset"
              :selected-count="1"
            />
          </div>
        `,
      },
    },
  };
});

vi.mock("~/components/spaces/controls/_.ts", () => ({
  default: {
    notes: {
      template: '<div data-testid="space-controls">Controls</div>',
    },
  },
}));

vi.mock("~/components/spaces/more/_.ts", () => ({
  default: {
    notes: {
      template: '<div data-testid="space-more">More</div>',
    },
  },
}));

vi.mock("~/components/spaces/tutorial/SpaceTutorial.vue", () => ({
  default: {
    methods: {
      startTutorial: startTutorialMock,
    },
    name: "SpaceTutorialStub",
    template: '<div data-testid="space-tutorial" />',
  },
}));

import ActiveSpace from "~/components/spaces/ActiveSpace.vue";

type Space = {
  id: string;
  name: string | null;
  description: string | null;
  type: "notes" | "unsupported";
  baseSettings: {
    deleteRequiresPassword: boolean;
    pinned: boolean;
  };
  createdAt: string;
  updatedAt: string;
};

function createSpace(): Space {
  return {
    id: "space-id",
    name: "Space",
    description: "Description",
    type: "notes",
    baseSettings: {
      deleteRequiresPassword: false,
      pinned: false,
    },
    createdAt: "2026-09-15T09:20:00.000Z",
    updatedAt: "2026-10-15T13:34:00.000Z",
  };
}

describe("ActiveSpace", () => {
  beforeEach(() => {
    globalThis.betterActionLogger = {
      add: actionLoggerAddMock,
      disable: vi.fn(),
      enable: vi.fn(),
      getActions: () => [],
      isEnabled: () => false,
    };
    activeSpace.value = createSpace();
    capabilitiesMock.notes.duplicate = true;
    isRegionLoading.value = false;
    isDesktop.value = true;
    isMobile.value = false;
    isFeatureDeleteActive.value = false;
    isSelectionActive.value = false;
    selectionSupportsDelete.value = false;
    duplicateMock.mockReset().mockResolvedValue({
      data: {
        id: "duplicate-id",
      },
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
    removeMock.mockReset().mockResolvedValue({
      data: undefined,
      ok: true,
    });
    setActiveMock.mockReset();
    showToastMock.mockReset();
    featureDeleteActionMock.mockReset();
    startTutorialMock.mockReset();
    selectionDeleteActionMock.mockReset();
    trackMock.mockClear();
    updateMock.mockReset().mockResolvedValue({
      data: undefined,
      ok: true,
    });
    updateDeletionProtectionMock.mockReset().mockResolvedValue({
      data: undefined,
      ok: true,
    });
    actionLoggerAddMock.mockReset();
  });

  afterEach(() => {
    document.body.classList.remove("fullscreen-mode");
    document.body.innerHTML = "";
    if (previousActionLogger) {
      globalThis.betterActionLogger = previousActionLogger;
    } else {
      Reflect.deleteProperty(globalThis, "betterActionLogger");
    }
  });

  it("renders the active space contract and registered components", async () => {
    const wrapper = await mountSuspended(ActiveSpace);
    const panel = wrapper.get('[role="tabpanel"]');

    expect(panel.attributes("aria-labelledby")).toContain("space-id");
    expect(wrapper.get("h1.name").text()).toBe("Space");
    expect(wrapper.get("p.description").text()).toBe("Description");
    expect(wrapper.find('[data-testid="space-content"]').exists()).toBe(true);
    expect(wrapper.find('[data-testid="space-controls"]').exists()).toBe(true);
  });

  it("labels the generic action and settings sections in the dropdown", async () => {
    const wrapper = await mountSuspended(ActiveSpace);

    await wrapper.getComponent(UiButton).trigger("click");

    const panelText = wrapper.get(".dropdown_panel").text();
    const actionsHeadingIndex = panelText.indexOf("Actions");
    const editNameIndex = panelText.indexOf("Edit name");
    const settingsHeadingIndex = panelText.indexOf("Settings");
    const pinSettingIndex = panelText.indexOf("Pin to list");

    expect(actionsHeadingIndex).toBeGreaterThanOrEqual(0);
    expect(actionsHeadingIndex).toBeLessThan(editNameIndex);
    expect(settingsHeadingIndex).toBeGreaterThan(editNameIndex);
    expect(settingsHeadingIndex).toBeLessThan(pinSettingIndex);
  });

  it("renders creation and modification metadata at the end of the dropdown", async () => {
    const wrapper = await mountSuspended(ActiveSpace);
    await wrapper.getComponent(UiButton).trigger("click");

    const typeSpecificOptions = wrapper.get('[data-testid="space-more"]');
    const timestamps = wrapper.get(".space_timestamps");
    const timestampRows = timestamps.findAll("p");
    const dividers = wrapper.findAllComponents(UiDivider);

    expect(timestampRows.map((row) => row.get("strong").text())).toEqual([
      "Last modified:",
      "Created:",
    ]);
    expect(
      timestampRows.map((row) => row.get("time").attributes("datetime")),
    ).toEqual([
      "2026-10-15T13:34:00.000Z",
      "2026-09-15T09:20:00.000Z",
    ]);
    expect(timestampRows.every((row) => row.find("br").exists())).toBe(true);
    expect(dividers).toHaveLength(3);
    expect(typeSpecificOptions.element.nextElementSibling).toBe(
      dividers.at(-1)?.element,
    );
    expect(timestamps.element.previousElementSibling).toBe(
      dividers.at(-1)?.element,
    );
    expect(timestamps.find("button, input").exists()).toBe(false);
  });

  it("links to the active space type documentation in a new tab", async () => {
    const wrapper = await mountSuspended(ActiveSpace);
    await wrapper.getComponent(UiButton).trigger("click");

    const documentationLink = wrapper.get(
      '[data-action-log="space.documentation.open"]',
    );

    expect(documentationLink.attributes("href")).toBe(
      "/docs/entities/spaces/notes/forUsers.html",
    );
    expect(documentationLink.attributes("rel")).toBe("noopener noreferrer");
    expect(documentationLink.attributes("target")).toBe("_blank");
    expect(documentationLink.attributes("aria-label")).toBe(
      "Open documentation for this space type",
    );
    expect(documentationLink.text()).toContain("Documentation");
    expect(documentationLink.findComponent(UiIcon).props("icon")).toBe(
      "open_in_tab",
    );

    await documentationLink.trigger("click");

    expect(wrapper.find(".dropdown_panel").exists()).toBe(false);
  });

  it("closes the menu and starts the registered tutorial", async () => {
    const wrapper = await mountSuspended(ActiveSpace);
    await wrapper.getComponent(UiButton).trigger("click");

    const tutorialAction = wrapper.get(
      '[data-action-log="space.tutorial.start"]',
    );
    expect(tutorialAction.text()).toContain("Start tutorial");
    await tutorialAction.trigger("click");
    await nextTick();

    expect(wrapper.find(".dropdown_panel").exists()).toBe(false);
    expect(startTutorialMock).toHaveBeenCalledOnce();
  });

  it("toggles fullscreen from the keyboard and cleans it on unmount", async () => {
    const wrapper = await mountSuspended(ActiveSpace, {
      attachTo: document.body,
    });

    document.body.dispatchEvent(
      new KeyboardEvent("keydown", {
        bubbles: true,
        code: "KeyF",
        key: "f",
      }),
    );
    await nextTick();
    expect(document.body.classList).toContain("fullscreen-mode");

    wrapper.unmount();
    expect(document.body.classList).not.toContain("fullscreen-mode");
  });

  it("exposes a bordered fullscreen exit and preserves the active context", async () => {
    const wrapper = await mountSuspended(ActiveSpace, {
      attachTo: document.body,
    });
    expect(
      wrapper.find('[data-action-log="space.fullscreen.exit"]').exists(),
    ).toBe(false);
    document.body.dispatchEvent(
      new KeyboardEvent("keydown", {
        key: "f",
        code: "KeyF",
        bubbles: true,
      }),
    );
    await nextTick();
    const owner = Symbol("test context");
    const cleanup = vi.fn();
    useContextModeStore().activate({
      owner,
      onClose: cleanup,
    });
    const exit = wrapper.get('[data-action-log="space.fullscreen.exit"]');
    expect(exit.text()).toBe("Exit fullscreen");
    const exitButton = wrapper
      .findAllComponents(UiButton)
      .find(
        (button) =>
          button.attributes("data-action-log") === "space.fullscreen.exit",
      );
    expect(exitButton?.props("noBorder")).toBeFalsy();
    await exit.trigger("click");
    await nextTick();
    expect(document.body.classList.contains("fullscreen-mode")).toBe(false);
    expect(useContextModeStore().activeOwner).toBe(owner);
    expect(cleanup).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(
      wrapper.get('[data-action-log="space.menu.toggle"]').element,
    );
    useContextModeStore().reset();
    wrapper.unmount();
  });

  it("does not exit fullscreen for an Escape already owned by another interaction", async () => {
    const wrapper = await mountSuspended(ActiveSpace);
    document.body.dispatchEvent(
      new KeyboardEvent("keydown", {
        key: "f",
        code: "KeyF",
        bubbles: true,
      }),
    );
    await nextTick();
    const event = new KeyboardEvent("keydown", {
      key: "Escape",
      bubbles: true,
      cancelable: true,
    });
    event.preventDefault();
    document.body.dispatchEvent(event);
    await nextTick();
    expect(document.body.classList.contains("fullscreen-mode")).toBe(true);
    wrapper.unmount();
  });

  it.each([
    false,
    true,
  ])(
    "offers deletion in Actions with a mobile-only header change (%s)",
    async (mobile) => {
      isMobile.value = mobile;
      const theme = themePalette("blue");
      const wrapper = await mountSuspended(ActiveSpace, {
        attachTo: document.body,
        global: {
          provide: theme.provide,
        },
      });
      expect(
        wrapper.findAll('[data-action-log="space.delete.request"]'),
      ).toHaveLength(mobile ? 0 : 1);
      await wrapper
        .get('[data-action-log="space.menu.toggle"]')
        .trigger("click");
      const deletions = wrapper
        .findAllComponents(UiButton)
        .filter(
          (button) =>
            button.attributes("data-action-log") === "space.delete.request",
        );
      expect(deletions).toHaveLength(mobile ? 1 : 2);
      const deletion = deletions[0];
      expect(deletion?.text()).toBe("Delete space");
      expect(deletion?.props()).toMatchObject({
        palette: "red",
        useThematicPalette: false,
      });
      await deletion?.trigger("click");
      await nextTick();
      expect(
        wrapper
          .get('[data-action-log="space.menu.toggle"]')
          .attributes("aria-expanded"),
      ).toBe("false");
      expect(document.querySelector('[role="alertdialog"]')).not.toBeNull();
      expect(removeMock).not.toHaveBeenCalled();
      const cancel = Array.from(
        document.querySelectorAll<HTMLButtonElement>(
          '[role="alertdialog"] button',
        ),
      ).find((button) => button.textContent?.trim() === "Cancel");
      if (!cancel) {
        throw new Error("Missing cancellation control");
      }
      cancel.click();
      await nextTick();
      expect(document.querySelector('[role="alertdialog"]')).toBeNull();
      expect(document.activeElement).toBe(
        wrapper.get('[data-action-log="space.menu.toggle"]').element,
      );
      expect(removeMock).not.toHaveBeenCalled();
      wrapper.unmount();
    },
  );

  it("opens space deletion from Delete without an active selection", async () => {
    const wrapper = await mountSuspended(ActiveSpace, {
      attachTo: document.body,
    });

    document.body.dispatchEvent(
      new KeyboardEvent("keydown", {
        bubbles: true,
        key: "Delete",
      }),
    );
    await nextTick();

    expect(
      document.body.querySelector('[data-action-log="space.delete.confirm"]'),
    ).not.toBeNull();
    wrapper.unmount();
  });

  it("routes Delete to an active feature independently of focus", async () => {
    isFeatureDeleteActive.value = true;
    const wrapper = await mountSuspended(ActiveSpace, {
      attachTo: document.body,
    });
    const previouslyFocusedInput = document.createElement("input");
    document.body.append(previouslyFocusedInput);

    previouslyFocusedInput.dispatchEvent(
      new KeyboardEvent("keydown", {
        bubbles: true,
        key: "Delete",
      }),
    );
    await nextTick();

    expect(featureDeleteActionMock).toHaveBeenCalledOnce();
    expect(
      document.body.querySelector('[data-action-log="space.delete.confirm"]'),
    ).toBeNull();
    wrapper.unmount();
  });

  it("does not handle Delete while another dialog is open", async () => {
    const wrapper = await mountSuspended(ActiveSpace, {
      attachTo: document.body,
    });
    const dialog = document.createElement("div");
    dialog.setAttribute("role", "alertdialog");
    const dialogButton = document.createElement("button");
    dialog.append(dialogButton);
    document.body.append(dialog);

    dialogButton.dispatchEvent(
      new KeyboardEvent("keydown", {
        bubbles: true,
        key: "Delete",
      }),
    );
    await nextTick();

    expect(
      document.body.querySelector('[data-action-log="space.delete.confirm"]'),
    ).toBeNull();
    wrapper.unmount();
  });

  it("routes Delete to an active selection delete action", async () => {
    isSelectionActive.value = true;
    selectionSupportsDelete.value = true;
    const wrapper = await mountSuspended(ActiveSpace, {
      attachTo: document.body,
    });

    document.body.dispatchEvent(
      new KeyboardEvent("keydown", {
        bubbles: true,
        key: "Delete",
      }),
    );
    await nextTick();

    expect(selectionDeleteActionMock).toHaveBeenCalledOnce();
    expect(
      document.body.querySelector('[data-action-log="space.delete.confirm"]'),
    ).toBeNull();
    wrapper.unmount();
  });

  it("does nothing on Delete when the active selection cannot be deleted", async () => {
    isSelectionActive.value = true;
    const wrapper = await mountSuspended(ActiveSpace, {
      attachTo: document.body,
    });

    document.body.dispatchEvent(
      new KeyboardEvent("keydown", {
        bubbles: true,
        key: "Delete",
      }),
    );
    await nextTick();

    expect(selectionDeleteActionMock).not.toHaveBeenCalled();
    expect(
      document.body.querySelector('[data-action-log="space.delete.confirm"]'),
    ).toBeNull();
    wrapper.unmount();
  });

  it("activates a duplicate after refreshing the space list", async () => {
    const wrapper = await mountSuspended(ActiveSpace);
    await wrapper.getComponent(UiButton).trigger("click");
    const buttons = wrapper.findAllComponents(UiButton);

    await buttons[3]?.trigger("click");

    expect(trackMock).toHaveBeenCalledTimes(1);
    expect(duplicateMock).toHaveBeenCalledWith("space-id", {
      onError: "silent",
    });
    expect(setActiveMock).toHaveBeenCalledWith("duplicate-id");
    expect(showToastMock).toHaveBeenCalledWith({
      description: expect.any(String),
      type: "success",
    });
    expect(fetchMock).toHaveBeenCalledWith(undefined, {
      onError: "warning",
    });
    expect(fetchMock.mock.invocationCallOrder[0]).toBeLessThan(
      setActiveMock.mock.invocationCallOrder[0] ?? 0,
    );
  });

  it("keeps the current space when duplication fails", async () => {
    duplicateMock.mockResolvedValue({
      error: {
        cancelled: false,
        code: 500,
        message: "Duplicate failed",
      },
      ok: false,
    });
    const wrapper = await mountSuspended(ActiveSpace);
    await wrapper.getComponent(UiButton).trigger("click");

    await wrapper.findAllComponents(UiButton)[3]?.trigger("click");

    expect(setActiveMock).not.toHaveBeenCalled();
    expect(fetchMock).not.toHaveBeenCalled();
    expect(fetchFullMock).not.toHaveBeenCalled();
    expect(showToastMock).toHaveBeenCalledWith({
      description: expect.any(String),
      type: "error",
    });
  });

  it("reacts to the active type and hides unsupported duplication", async () => {
    const wrapper = await mountSuspended(ActiveSpace);
    await wrapper.get('[data-action-log="space.menu.toggle"]').trigger("click");
    expect(wrapper.find('[data-action-log="space.duplicate"]').exists()).toBe(
      true,
    );

    activeSpace.value = {
      ...createSpace(),
      id: "other-id",
      type: "unsupported",
    };
    await nextTick();
    expect(wrapper.find('[data-action-log="space.duplicate"]').exists()).toBe(
      false,
    );
    expect(
      wrapper.find('[data-action-log="space.tutorial.start"]').exists(),
    ).toBe(false);
    activeSpace.value = createSpace();
    await nextTick();
    expect(wrapper.find('[data-action-log="space.duplicate"]').exists()).toBe(
      true,
    );
    wrapper.unmount();
  });

  it.each([
    "unsupported",
    "missing",
    "pending",
  ] as const)(
    "rejects a stale duplicate click when the space is %s",
    async (state) => {
      const wrapper = await mountSuspended(ActiveSpace);
      await wrapper
        .get('[data-action-log="space.menu.toggle"]')
        .trigger("click");
      const action = wrapper.get('[data-action-log="space.duplicate"]');
      if (state === "unsupported") {
        activeSpace.value = {
          ...createSpace(),
          type: "unsupported",
        };
      } else if (state === "missing") {
        activeSpace.value = null;
      } else {
        isRegionLoading.value = true;
      }
      await action.trigger("click");
      expect(duplicateMock).not.toHaveBeenCalled();
      expect(trackMock).not.toHaveBeenCalled();
      expect(setActiveMock).not.toHaveBeenCalled();
      wrapper.unmount();
    },
  );

  it("shows one localized refusal when a stale client receives HTTP 422", async () => {
    duplicateMock.mockResolvedValue({
      ok: false,
      error: {
        cancelled: false,
        code: 422,
        message: "Server message",
      },
    });
    const wrapper = await mountSuspended(ActiveSpace);
    await wrapper.get('[data-action-log="space.menu.toggle"]').trigger("click");
    await wrapper.get('[data-action-log="space.duplicate"]').trigger("click");
    expect(showToastMock).toHaveBeenCalledTimes(1);
    expect(showToastMock).toHaveBeenCalledWith({
      description: "This space type does not support duplication",
      type: "error",
    });
    expect(fetchMock).not.toHaveBeenCalled();
    expect(setActiveMock).not.toHaveBeenCalled();
    wrapper.unmount();
  });

  it.each([
    {
      cancelled: true,
      code: 0,
    },
    {
      cancelled: false,
      code: 401,
    },
  ])(
    "does not duplicate cancellation/session notifications: %o",
    async (error) => {
      duplicateMock.mockResolvedValue({
        ok: false,
        error: {
          ...error,
          message: null,
        },
      });
      const wrapper = await mountSuspended(ActiveSpace);
      await wrapper
        .get('[data-action-log="space.menu.toggle"]')
        .trigger("click");
      await wrapper.get('[data-action-log="space.duplicate"]').trigger("click");
      expect(showToastMock).not.toHaveBeenCalled();
      expect(setActiveMock).not.toHaveBeenCalled();
      expect(fetchMock).not.toHaveBeenCalled();
      wrapper.unmount();
    },
  );

  it("persists pinning and refreshes list and full data", async () => {
    const wrapper = await mountSuspended(ActiveSpace);
    await wrapper.getComponent(UiButton).trigger("click");

    await wrapper.getComponent(UiCheckbox).get("button").trigger("click");

    expect(updateMock).toHaveBeenCalledWith("space-id", {
      baseSettings: {
        pinned: true,
      },
    });
    await vi.waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(undefined, {
        onError: "warning",
      });
      expect(fetchFullMock).toHaveBeenCalledWith("space-id", {
        onError: "warning",
      });
    });
  });

  it("enables deletion protection and refreshes authoritative data", async () => {
    const wrapper = await mountSuspended(ActiveSpace);
    await wrapper.getComponent(UiButton).trigger("click");

    await wrapper
      .findAllComponents(UiCheckbox)[1]
      ?.get("button")
      .trigger("click");

    expect(updateDeletionProtectionMock).toHaveBeenCalledWith("space-id", {
      enabled: true,
    });
    await vi.waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(undefined, {
        onError: "warning",
      });
      expect(fetchFullMock).toHaveBeenCalledWith("space-id", {
        onError: "warning",
      });
    });
    expect(actionLoggerAddMock).toHaveBeenCalledWith(
      "space.deletionProtection.enable",
    );
  });

  it("requests the current password before disabling deletion protection", async () => {
    activeSpace.value = createSpace();
    activeSpace.value.baseSettings.deleteRequiresPassword = true;
    const wrapper = await mountSuspended(ActiveSpace, {
      attachTo: document.body,
    });
    await wrapper.getComponent(UiButton).trigger("click");

    await wrapper
      .findAllComponents(UiCheckbox)[1]
      ?.get("button")
      .trigger("click");
    await nextTick();

    const dialog = wrapper
      .findAllComponents(CurrentPasswordConfirmDialog)
      .find((component) => component.props("modelValue"));
    if (!dialog) {
      throw new Error("Disable-protection dialog not found");
    }
    dialog.vm.$emit("confirmed", "current-password");

    await vi.waitFor(() => {
      expect(updateDeletionProtectionMock).toHaveBeenCalledWith(
        "space-id",
        {
          enabled: false,
          password: "current-password",
        },
        {
          onError: "silent",
        },
      );
    });
    expect(actionLoggerAddMock).toHaveBeenCalledWith(
      "space.deletionProtection.disable",
    );
    await vi.waitFor(() => {
      expect(document.body.querySelector('[role="dialog"]')).toBeNull();
    });
    wrapper.unmount();
  });

  it("keeps protection enabled and shows an inline incorrect-password error", async () => {
    activeSpace.value = createSpace();
    activeSpace.value.baseSettings.deleteRequiresPassword = true;
    updateDeletionProtectionMock.mockResolvedValue({
      error: {
        code: 403,
        message: "Invalid password",
      },
      ok: false,
    });
    const wrapper = await mountSuspended(ActiveSpace, {
      attachTo: document.body,
    });
    await wrapper.getComponent(UiButton).trigger("click");
    await wrapper
      .findAllComponents(UiCheckbox)[1]
      ?.get("button")
      .trigger("click");
    await nextTick();

    const dialog = wrapper
      .findAllComponents(CurrentPasswordConfirmDialog)
      .find((component) => component.props("modelValue"));
    if (!dialog) {
      throw new Error("Disable-protection dialog not found");
    }
    dialog.vm.$emit("confirmed", "incorrect-password");

    await vi.waitFor(() => {
      expect(dialog.props("error")).toBe("The current password is incorrect");
    });
    expect(actionLoggerAddMock).not.toHaveBeenCalled();
    expect(activeSpace.value.baseSettings.deleteRequiresPassword).toBe(true);
    wrapper.unmount();
  });

  it("saves a changed field and refreshes space data", async () => {
    const wrapper = await mountSuspended(ActiveSpace);

    wrapper.getComponent(UiEditableField).vm.$emit("save", "Renamed");
    await nextTick();
    await nextTick();

    expect(updateMock).toHaveBeenCalledWith("space-id", {
      name: "Renamed",
    });
    expect(fetchMock).toHaveBeenCalledWith(undefined, {
      onError: "warning",
    });
    expect(fetchFullMock).toHaveBeenCalledWith("space-id", {
      onError: "warning",
    });
  });

  it("deletes the space after confirmation", async () => {
    const wrapper = await mountSuspended(ActiveSpace);
    const buttons = wrapper.findAllComponents(UiButton);
    await buttons.at(-1)?.trigger("click");
    await nextTick();

    document.body
      .querySelector<HTMLButtonElement>(
        '[data-action-log="space.delete.confirm"]',
      )
      ?.click();
    await nextTick();
    await nextTick();

    expect(removeMock).toHaveBeenCalledWith("space-id", undefined, {
      onError: "silent",
    });
    expect(showToastMock).toHaveBeenCalledWith({
      description: expect.any(String),
      type: "success",
    });
    wrapper.unmount();
  });

  it("submits the current password when deleting a protected space", async () => {
    activeSpace.value = createSpace();
    activeSpace.value.baseSettings.deleteRequiresPassword = true;
    const wrapper = await mountSuspended(ActiveSpace, {
      attachTo: document.body,
    });

    await wrapper
      .get('[data-action-log="space.delete.request"]')
      .trigger("click");
    await nextTick();
    const input = document.body.querySelector<HTMLInputElement>("input");
    if (!input) {
      throw new Error("Password input not found");
    }
    input.value = "current-password";
    input.dispatchEvent(
      new Event("input", {
        bubbles: true,
      }),
    );
    document.body.querySelector("form")?.dispatchEvent(
      new Event("submit", {
        bubbles: true,
        cancelable: true,
      }),
    );

    await vi.waitFor(() => {
      expect(removeMock).toHaveBeenCalledWith(
        "space-id",
        {
          password: "current-password",
        },
        {
          onError: "silent",
        },
      );
    });
    wrapper.unmount();
  });
  it("themes ordinary space actions and keeps the destructive control fixed red", async () => {
    const theme = themePalette("blue");
    const wrapper = await mountSuspended(ActiveSpace, {
      global: {
        provide: theme.provide,
      },
    });
    const remove = wrapper
      .findAllComponents(UiButton)
      .find(
        (button) =>
          button.attributes("data-action-log") === "space.delete.request",
      );
    expect(remove?.props()).toMatchObject({
      palette: "red",
      useThematicPalette: false,
      noBackground: true,
      icon: {
        palette: "red",
        state: "active",
        fixedState: true,
      },
    });
    await wrapper.get('[data-action-log="space.menu.toggle"]').trigger("click");
    const edit = wrapper
      .findAllComponents(UiButton)
      .find(
        (button) => button.attributes("data-action-log") === "space.name.edit",
      );
    expect(edit?.props()).toMatchObject({
      noBackground: true,
      useThematicPalette: true,
    });
    expect(edit?.getComponent(UiIcon).props("palette")).toBe("blue");
    for (const checkbox of wrapper.findAllComponents(UiCheckbox)) {
      expect(checkbox.props()).toMatchObject({
        noBackground: true,
        useThematicPalette: true,
      });
    }
    theme.palette.value = "forest";
    await wrapper.vm.$nextTick();
    expect(remove?.getComponent(UiIcon).props("palette")).toBe("red");
    expect(edit?.getComponent(UiIcon).props("palette")).toBe("forest");
    wrapper.unmount();
  });
  it("silences a protected action cancelled by logout", {
    tags: [
      "auth",
    ],
  }, async () => {
    activeSpace.value = createSpace();
    activeSpace.value.baseSettings.deleteRequiresPassword = true;
    updateDeletionProtectionMock.mockResolvedValue({
      ok: false,
      error: {
        cancelled: true,
        code: 0,
        message: null,
      },
    });
    const wrapper = await mountSuspended(ActiveSpace, {
      attachTo: document.body,
    });
    await wrapper.getComponent(UiButton).trigger("click");
    await wrapper
      .findAllComponents(UiCheckbox)[1]
      ?.get("button")
      .trigger("click");
    await nextTick();
    const dialog = wrapper
      .findAllComponents(CurrentPasswordConfirmDialog)
      .find((component) => component.props("modelValue"));
    if (!dialog) {
      throw new Error("Disable-protection dialog missing");
    }
    dialog.vm.$emit("confirmed", "password");
    await vi.waitFor(() =>
      expect(updateDeletionProtectionMock).toHaveBeenCalledOnce(),
    );
    await nextTick();
    expect(dialog.props("error")).toBeNull();
    expect(actionLoggerAddMock).not.toHaveBeenCalled();
    wrapper.unmount();
  });
  it("starts an empty space name from its blank heading and saves on blur", async () => {
    activeSpace.value = {
      ...createSpace(),
      name: null,
    };
    const wrapper = await mountSuspended(ActiveSpace);
    const heading = wrapper.get("h1");
    expect(heading.attributes("aria-label")).toBeTruthy();
    await heading.trigger("click");
    expect(heading.attributes("role")).toBe("textbox");
    heading.element.textContent = "Named space";
    await heading.trigger("input");
    await heading.trigger("focusout");
    await vi.waitFor(() =>
      expect(updateMock).toHaveBeenCalledWith("space-id", {
        name: "Named space",
      }),
    );
    wrapper.unmount();
  });

  it.each([
    "retry",
    "cancelled",
    "unauthorized",
    "changed-space",
  ])("handles failed space name save: %s", async (reason) => {
    const wrapper = await mountSuspended(ActiveSpace);
    let fail: ((result: unknown) => void) | undefined;
    updateMock.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          fail = resolve;
        }),
    );
    const heading = wrapper.get("h1");
    await heading.trigger("click");
    heading.element.textContent = "Space draft";
    await heading.trigger("input");
    await heading.trigger("focusout");
    wrapper
      .findAllComponents(UiEditableField)[0]
      ?.vm.$emit("save", "Duplicate");
    expect(updateMock).toHaveBeenCalledOnce();
    if (reason === "changed-space") {
      activeSpace.value = {
        ...createSpace(),
        id: "other-space",
      };
    }
    fail?.({
      ok: false,
      error: {
        cancelled: reason === "cancelled",
        code: reason === "unauthorized" ? 401 : 500,
        message: null,
      },
    });
    await vi.waitFor(() => {
      if (reason === "retry") {
        expect(wrapper.get('[role="textbox"]').text()).toBe("Space draft");
      } else {
        expect(wrapper.find("[contenteditable]").exists()).toBe(false);
      }
    });
    if (reason === "retry") {
      await wrapper.get('[role="textbox"]').trigger("keydown", {
        key: "Enter",
      });
      await vi.waitFor(() => expect(updateMock).toHaveBeenCalledTimes(2));
    }
    wrapper.unmount();
  });
  it.each([
    "name",
    "description",
  ])("clears %s to null on blur", async (field) => {
    const wrapper = await mountSuspended(ActiveSpace);
    const editor = wrapper.get(field === "name" ? "h1" : "p.description");
    await editor.trigger("click");
    editor.element.textContent = "";
    await editor.trigger("input");
    await editor.trigger("focusout");
    await vi.waitFor(() =>
      expect(updateMock).toHaveBeenCalledWith("space-id", {
        [field]: null,
      }),
    );
    wrapper.unmount();
  });

  it("restores a failed description draft into the description element", async () => {
    updateMock.mockResolvedValueOnce({
      ok: false,
      error: {
        cancelled: false,
        code: 500,
        message: null,
      },
    });
    const wrapper = await mountSuspended(ActiveSpace);
    const description = wrapper.get("p.description");
    await description.trigger("click");
    description.element.textContent = "Description draft";
    await description.trigger("input");
    await description.trigger("focusout");
    await vi.waitFor(() => {
      expect(description.attributes("role")).toBe("textbox");
      expect(description.text()).toBe("Description draft");
    });
    expect(wrapper.get("h1").attributes("contenteditable")).toBeUndefined();
    wrapper.unmount();
  });
});
