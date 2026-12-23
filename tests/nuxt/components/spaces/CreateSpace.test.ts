/**
 * Tests for spaces.
 *
 * @module-tag spaces
 */
import { mockNuxtImport, mountSuspended } from "@nuxt/test-utils/runtime";
import { flushPromises } from "@vue/test-utils";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { DEFAULT_BASE_SETTINGS } from "~~/shared/constants/spaces/baseSettings.js";
import { DEFAULT_NOTES_SETTINGS } from "~~/shared/constants/spaces/settings/notes.js";

import CreateSpace from "~/components/spaces/CreateSpace.vue";
import UiButton from "~/components/ui/Button/UiButton.vue";
import UiCheckbox from "~/components/ui/Checkbox/UiCheckbox.vue";
import UiSelect from "~/components/ui/Select/UiSelect.vue";

const PRESET = {
  type: "notes" as const,
  values: [
    {
      afterId: null,
      canBeComplete: true,
      palette: null,
      createdAt: null,
      id: null,
      name: "Copied note",
      updatedAt: null,
      items: [
        {
          complete: true,
          createdAt: null,
          id: null,
          noteId: null,
          file: null,
          fileId: null,
          type: "text" as const,
          updatedAt: null,
          value: "Copied value",
        },
      ],
      spaceId: null,
    },
  ],
};

const { createMock, fetchMock, setActiveMock, showToastMock, user } =
  vi.hoisted(() => ({
    createMock: vi.fn(),
    fetchMock: vi.fn(),
    setActiveMock: vi.fn(),
    showToastMock: vi.fn(),
    user: {
      value: {
        id: "c66c2400-a250-4471-9781-812dc47195fb",
      } as {
        id: string;
      } | null,
    },
  }));

mockNuxtImport("useUserSession", () => () => ({
  user,
}));

vi.mock("~/components/spaces/tutorial/SpaceCreationTutorial.vue", () => ({
  default: {
    name: "SpaceCreationTutorialStub",
    props: [
      "spaceType",
      "pending",
    ],
    template: "<div />",
  },
}));

vi.mock("~/stores/spaces/index.ts", () => ({
  default: () => ({
    create: createMock,
    fetch: fetchMock,
  }),
}));

vi.mock("~/stores/spaces/active.ts", () => ({
  default: () => ({
    setActive: setActiveMock,
  }),
}));

vi.mock("~/composables/useToast.ts", () => ({
  default: () => ({
    show: showToastMock,
  }),
}));

async function selectNotes(
  wrapper: Awaited<ReturnType<typeof mountSuspended>>,
) {
  const select = wrapper.getComponent(UiSelect);
  await select.get('[role="combobox"]').trigger("click");
  await select.get('[role="option"]').trigger("click");
}

describe("CreateSpace", () => {
  beforeEach(() => {
    user.value = {
      id: "c66c2400-a250-4471-9781-812dc47195fb",
    };
    createMock.mockReset();
    fetchMock.mockReset().mockResolvedValue({
      data: [],
      ok: true,
    });
    setActiveMock.mockReset();
    showToastMock.mockReset();
  });

  it("highlights the required type after an incomplete attempt", async () => {
    const wrapper = await mountSuspended(CreateSpace);

    await wrapper.getComponent(UiButton).trigger("click");
    await flushPromises();

    expect(wrapper.getComponent(UiSelect).props("highlight")).toBe(true);
    expect(createMock).not.toHaveBeenCalled();
  });

  it("keeps deletion protection when creating without a master password", {
    tags: [
      "space/passwords",
    ],
  }, async () => {
    createMock.mockResolvedValue({
      ok: true,
      data: {
        success: [
          {
            id: "vault",
            tempId: null,
          },
        ],
        failed: [],
      },
    });
    const wrapper = await mountSuspended(CreateSpace);
    const select = wrapper.getComponent(UiSelect);
    await select.get('[role="combobox"]').trigger("click");
    const option = select
      .findAll('[role="option"]')
      .find((item) => item.text().includes("Passwords"));
    if (!option) {
      throw new Error("Missing password option");
    }
    await option.trigger("click");
    await flushPromises();
    const submit = wrapper.get('[data-action-log="space.create"]');
    await submit.trigger("click");
    await flushPromises();
    expect(createMock).not.toHaveBeenCalled();
    expect(wrapper.get('[role="alert"]').text()).toContain(
      "nonempty master password",
    );
    await wrapper
      .get('[data-action-log="passwords.master.toggle"]')
      .trigger("click");
    await submit.trigger("click");
    await flushPromises();
    expect(createMock).toHaveBeenCalledWith([
      expect.objectContaining({
        baseSettings: {
          ...DEFAULT_BASE_SETTINGS,
          deleteRequiresPassword: true,
        },
        settings: null,
        type: "passwords",
        values: {
          mode: "server",
          cryptoContextId: expect.any(String),
          envelope: null,
          fingerprint: null,
        },
      }),
    ]);
    wrapper.unmount();
  });

  it("creates a notes space and activates it", async () => {
    createMock.mockResolvedValue({
      data: {
        failed: [],
        success: [
          {
            id: "space-id",
            tempId: null,
          },
        ],
      },
      ok: true,
    });
    const wrapper = await mountSuspended(CreateSpace);
    const inputs = wrapper.findAll("input");
    await inputs[0]?.setValue("Space");
    await inputs[1]?.setValue("Description");
    await selectNotes(wrapper);
    expect(
      wrapper
        .getComponent({
          name: "SpaceCreationTutorialStub",
        })
        .props("spaceType"),
    ).toBe("notes");

    await wrapper.getComponent(UiButton).trigger("click");
    await flushPromises();

    expect(createMock).toHaveBeenCalledWith([
      expect.objectContaining({
        baseSettings: DEFAULT_BASE_SETTINGS,
        description: "Description",
        name: "Space",
        settings: DEFAULT_NOTES_SETTINGS,
        type: "notes",
        userId: "c66c2400-a250-4471-9781-812dc47195fb",
        values: [],
      }),
    ]);
    expect(fetchMock).toHaveBeenCalledWith(undefined, {
      onError: "warning",
    });
    expect(setActiveMock).toHaveBeenCalledWith("space-id");
    expect(wrapper.emitted("created")).toEqual([
      [
        {
          id: "space-id",
          type: "notes",
        },
      ],
    ]);
  });

  it("creates a deletion-protected space", async () => {
    createMock.mockResolvedValue({
      data: {
        failed: [],
        success: [
          {
            id: "space-id",
            tempId: null,
          },
        ],
      },
      ok: true,
    });
    const wrapper = await mountSuspended(CreateSpace);
    await selectNotes(wrapper);

    await wrapper
      .findAllComponents(UiCheckbox)[0]
      ?.get("button")
      .trigger("click");
    await wrapper.getComponent(UiButton).trigger("click");
    await flushPromises();

    expect(createMock).toHaveBeenCalledWith([
      expect.objectContaining({
        baseSettings: {
          deleteRequiresPassword: true,
          pinned: false,
        },
      }),
    ]);
  });

  it("keeps creation pending while the parent post-create action runs", async () => {
    const wrapper = await mountSuspended(CreateSpace, {
      props: {
        postCreatePending: true,
      },
    });

    await wrapper.getComponent(UiButton).trigger("click");
    await flushPromises();

    expect(wrapper.getComponent(UiButton).props("isLoading")).toBe(true);
    expect(
      wrapper
        .getComponent({
          name: "SpaceCreationTutorialStub",
        })
        .props("pending"),
    ).toBe(true);
    expect(createMock).not.toHaveBeenCalled();
  });

  it("keeps the form available after a request failure", async () => {
    createMock.mockResolvedValue({
      error: {
        code: 500,
        message: null,
      },
      ok: false,
    });
    const wrapper = await mountSuspended(CreateSpace);
    await wrapper.get('input[aria-label="Name"]').setValue("Retry name");
    await wrapper
      .get('input[aria-label="Description"]')
      .setValue("Retry description");
    await selectNotes(wrapper);

    await wrapper.getComponent(UiButton).trigger("click");
    await flushPromises();

    expect(wrapper.getComponent(UiButton).props("isLoading")).toBe(false);
    expect(wrapper.emitted("created")).toBeUndefined();
    expect(wrapper.get('input[aria-label="Name"]').element).toHaveProperty(
      "value",
      "Retry name",
    );
    expect(
      wrapper.get('input[aria-label="Description"]').element,
    ).toHaveProperty("value", "Retry description");
    expect(wrapper.getComponent(UiSelect).props("modelValue")).toMatchObject({
      id: "notes",
    });
  });

  it("preselects an editable initial type and sends its preset", async () => {
    createMock.mockResolvedValue({
      data: {
        failed: [],
        success: [
          {
            id: "space-id",
            tempId: null,
          },
        ],
      },
      ok: true,
    });
    const wrapper = await mountSuspended(CreateSpace, {
      props: {
        initialType: "notes",
        preset: PRESET,
      },
    });

    expect(wrapper.getComponent(UiSelect).props()).toMatchObject({
      disabled: false,
      modelValue: expect.objectContaining({
        id: "notes",
      }),
    });

    await wrapper.getComponent(UiButton).trigger("click");
    await flushPromises();

    expect(createMock).toHaveBeenCalledWith([
      expect.objectContaining({
        settings: DEFAULT_NOTES_SETTINGS,
        type: "notes",
        values: PRESET.values,
      }),
    ]);
  });

  it("does not use a preset as the initial type", async () => {
    const wrapper = await mountSuspended(CreateSpace, {
      props: {
        preset: PRESET,
      },
    });

    expect(wrapper.getComponent(UiSelect).props("modelValue")).toBeNull();

    await wrapper.getComponent(UiButton).trigger("click");
    await flushPromises();

    expect(createMock).not.toHaveBeenCalled();
  });

  it("reports a partial response with no created space", async () => {
    createMock.mockResolvedValue({
      data: {
        failed: [
          {
            reason: "Failed",
            tempId: null,
          },
        ],
        success: [],
      },
      ok: true,
    });
    const wrapper = await mountSuspended(CreateSpace);
    await selectNotes(wrapper);

    await wrapper.getComponent(UiButton).trigger("click");
    await flushPromises();

    expect(showToastMock).toHaveBeenCalledWith({
      description: expect.any(String),
      type: "error",
    });
    expect(setActiveMock).not.toHaveBeenCalled();
  });

  it("focuses its heading through the exposed API", async () => {
    const wrapper = await mountSuspended(CreateSpace, {
      attachTo: document.body,
    });

    wrapper.vm.focusHeading();

    expect(document.activeElement).toBe(wrapper.get("h1").element);
    wrapper.unmount();
  });
});
