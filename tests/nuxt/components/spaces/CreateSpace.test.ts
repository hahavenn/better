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

// Keep form descendants mounted across loading changes in the test renderer.
vi.mock("~/components/ui/Dialog/UiDialog.vue", () => ({
  default: {
    name: "UiDialog",
    template:
      '<section role="dialog"><slot name="header" title-id="title"/><slot/><slot name="actions"/><slot name="primary-action"/></section>',
  },
}));

vi.mock("~/components/spaces/creation/_.js", () => ({
  default: {
    notes: {
      name: "NoteAction",
      props: [
        "data",
        "spaceId",
      ],
      emits: [
        "completed",
      ],
      template: "<div />",
    },
  },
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
    spaces: [
      {
        id: "space-id",
      },
      {
        id: "vault",
      },
    ],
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

    await wrapper.get('[data-action-log="space.create"]').trigger("click");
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
    const [master, repeat] = wrapper.findAll('input[type="password"]');
    if (!(master && repeat)) {
      throw new Error("Missing master password fields");
    }
    expect(submit.attributes("disabled")).toBeDefined();
    await master.setValue("example");
    expect(submit.attributes("disabled")).toBeDefined();
    await repeat.setValue("different");
    expect(submit.attributes("disabled")).toBeDefined();
    expect(wrapper.text()).toContain("nonempty master password");
    await repeat.setValue("example");
    expect(submit.attributes("disabled")).toBeUndefined();
    await master.setValue("");
    expect(submit.attributes("disabled")).toBeDefined();
    expect(createMock).not.toHaveBeenCalled();
    await wrapper
      .get('[data-action-log="passwords.master.toggle"]')
      .trigger("click");
    expect(submit.attributes("disabled")).toBeUndefined();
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

    await wrapper.get('[data-action-log="space.create"]').trigger("click");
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
      deferSelection: true,
      onError: "silent",
    });
    expect(setActiveMock).toHaveBeenCalledWith("space-id");
    expect(wrapper.emitted("close")).toHaveLength(1);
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
    await wrapper.get('[data-action-log="space.create"]').trigger("click");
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

  it("keeps the source active until the transfer finishes and prevents a second submit", async () => {
    const pending = Promise.withResolvers<boolean>();
    const transfer = vi.fn(() => pending.promise);
    createMock.mockResolvedValue({
      ok: true,
      data: {
        success: [
          {
            id: "space-id",
          },
        ],
        failed: [],
      },
    });
    const wrapper = await mountSuspended(CreateSpace, {
      props: {
        initialType: "notes",
        transfer,
      },
    });
    const submit = wrapper.get('[data-action-log="space.create"]');
    await submit.trigger("click");
    await flushPromises();
    expect(transfer).toHaveBeenCalledWith("space-id");
    expect(setActiveMock).not.toHaveBeenCalled();
    await submit.trigger("click");
    expect(createMock).toHaveBeenCalledTimes(1);
    pending.resolve(true);
    await flushPromises();
    expect(setActiveMock).toHaveBeenCalledWith("space-id");
    expect(wrapper.emitted("close")).toHaveLength(1);
    wrapper.unmount();
  });

  it.each([
    true,
    false,
  ])(
    "waits for the registered move before activation (session ended: %s)",
    async (sessionEnded) => {
      createMock.mockResolvedValue({
        ok: true,
        data: {
          success: [
            {
              id: "space-id",
            },
          ],
          failed: [],
        },
      });
      const data = {
        action: "moveNote",
        noteId: "source-note",
      };
      const wrapper = await mountSuspended(CreateSpace, {
        props: {
          initialType: "notes",
          postAction: {
            type: "notes",
            data,
          },
        },
      });
      await wrapper.get('[data-action-log="space.create"]').trigger("click");
      await flushPromises();
      const action = wrapper.getComponent({
        name: "NoteAction",
      });
      expect(action.props()).toMatchObject({
        spaceId: "space-id",
        data,
      });
      expect(setActiveMock).not.toHaveBeenCalled();
      action.vm.$emit("completed", sessionEnded);
      expect(setActiveMock).toHaveBeenCalledTimes(sessionEnded ? 0 : 1);
      expect(wrapper.emitted("close")).toHaveLength(1);
      wrapper.unmount();
    },
  );

  it("retries only the list read and withholds the transfer when the destination is unavailable", async () => {
    createMock.mockResolvedValue({
      ok: true,
      data: {
        success: [
          {
            id: "missing",
          },
        ],
        failed: [],
      },
    });
    fetchMock.mockResolvedValue({
      ok: false,
      error: {
        cancelled: false,
      },
    });
    const transfer = vi.fn();
    const wrapper = await mountSuspended(CreateSpace, {
      props: {
        initialType: "notes",
        transfer,
      },
    });
    await wrapper.get('[data-action-log="space.create"]').trigger("click");
    await flushPromises();
    expect(createMock).toHaveBeenCalledOnce();
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(transfer).not.toHaveBeenCalled();
    expect(setActiveMock).not.toHaveBeenCalled();
    expect(showToastMock).toHaveBeenCalledWith(
      expect.objectContaining({
        type: "warning",
      }),
    );
    expect(wrapper.emitted("close")).toHaveLength(1);
    wrapper.unmount();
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

    await wrapper.get('[data-action-log="space.create"]').trigger("click");
    await flushPromises();

    expect(wrapper.getComponent(UiSelect).props("disabled")).toBe(false);
    expect(wrapper.emitted("close")).toBeUndefined();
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

  it("preselects a locked transfer type and sends its preset", async () => {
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
      disabled: true,
      modelValue: expect.objectContaining({
        id: "notes",
      }),
    });

    await wrapper.get('[data-action-log="space.create"]').trigger("click");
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

    await wrapper.get('[data-action-log="space.create"]').trigger("click");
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

    await wrapper.get('[data-action-log="space.create"]').trigger("click");
    await flushPromises();

    expect(showToastMock).toHaveBeenCalledWith({
      description: expect.any(String),
      type: "error",
    });
    expect(setActiveMock).not.toHaveBeenCalled();
  });

  it("closes without creating on cancel", async () => {
    const wrapper = await mountSuspended(CreateSpace);
    await wrapper
      .get('[data-action-log="space.create.cancel"]')
      .trigger("click");
    expect(wrapper.emitted("close")).toHaveLength(1);
    expect(createMock).not.toHaveBeenCalled();
    wrapper.unmount();
  });
});
