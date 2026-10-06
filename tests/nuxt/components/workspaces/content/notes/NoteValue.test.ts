import { mountSuspended } from "@nuxt/test-utils/runtime";
import { flushPromises } from "@vue/test-utils";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { notesRefreshKey } from "~/components/workspaces/content/notes/provideInject.js";

import UiCheckbox from "~/components/ui/Checkbox/UiCheckbox.vue";
import UiConfirmDialog from "~/components/ui/ConfirmDialog/UiConfirmDialog.vue";
import UiEditableField from "~/components/ui/EditableField/UiEditableField.vue";
import NoteValue from "~/components/workspaces/content/notes/NoteValue.vue";

const mocks = vi.hoisted(() => ({
  activeWorkspace: {
    value: {
      id: "workspace-id",
    },
  },
  duplicate: vi.fn(),
  fullWorkspace: {
    value: {
      settings: {
        deleteWithoutConfirm: false,
      },
    },
  },
  remove: vi.fn(),
  track: vi.fn(async (operation: () => unknown) => operation()),
  update: vi.fn(),
}));

vi.mock("~/stores/workspaces/values/notes/values/notesValues.js", () => ({
  default: () => ({
    duplicate: mocks.duplicate,
    remove: mocks.remove,
    update: mocks.update,
  }),
}));
vi.mock("~/composables/useActiveWorkspace.js", () => ({
  default: () => mocks.activeWorkspace,
}));
vi.mock("~/composables/useContainerLoading.ts", () => ({
  default: () => ({
    track: mocks.track,
  }),
}));
vi.mock("~/composables/useNotesFullWorkspace.js", () => ({
  default: () => mocks.fullWorkspace,
}));

const NOTE_VALUE = {
  complete: false,
  createdAt: "2026-01-01T00:00:00.000Z",
  id: "value-id",
  noteId: "note-id",
  type: "text" as const,
  updatedAt: "2026-01-01T00:00:00.000Z",
  value: "First value",
};

describe("NoteValue", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.fullWorkspace.value.settings.deleteWithoutConfirm = false;
    mocks.update.mockResolvedValue({
      ok: true,
    });
    mocks.duplicate.mockResolvedValue({
      ok: true,
    });
    mocks.remove.mockResolvedValue({
      ok: true,
    });
  });

  async function mountValue(refresh = vi.fn()) {
    const wrapper = await mountSuspended(NoteValue, {
      global: {
        provide: {
          [notesRefreshKey as symbol]: refresh,
        },
      },
      props: {
        canBeComplete: true,
        noteId: "note-id",
        noteValue: NOTE_VALUE,
        palette: "neutral",
      },
    });
    return {
      refresh,
      wrapper,
    };
  }

  it("updates completion and refreshes after success", async () => {
    const { refresh, wrapper } = await mountValue();

    wrapper.findComponent(UiCheckbox).vm.$emit("toggle", true);
    await flushPromises();

    expect(mocks.update).toHaveBeenCalledWith(
      "workspace-id",
      "note-id",
      "value-id",
      {
        complete: true,
      },
    );
    expect(refresh).toHaveBeenCalledOnce();
  });

  it("saves non-empty edited text", async () => {
    const { wrapper } = await mountValue();

    wrapper.findComponent(UiEditableField).vm.$emit("save", "Changed");
    await flushPromises();

    expect(mocks.update).toHaveBeenCalledWith(
      "workspace-id",
      "note-id",
      "value-id",
      {
        value: "Changed",
      },
    );
  });

  it("deletes immediately when confirmation is disabled", async () => {
    mocks.fullWorkspace.value.settings.deleteWithoutConfirm = true;
    const { wrapper } = await mountValue();

    wrapper.findComponent(UiEditableField).vm.$emit("delete");
    await flushPromises();

    expect(mocks.remove).toHaveBeenCalledWith(
      "workspace-id",
      "note-id",
      "value-id",
    );
    expect(wrapper.emitted("removed")).toHaveLength(1);
  });

  it("opens a confirmation dialog when required", async () => {
    const { wrapper } = await mountValue();

    wrapper.findComponent(UiEditableField).vm.$emit("delete");
    await wrapper.vm.$nextTick();

    expect(wrapper.findComponent(UiConfirmDialog).props("modelValue")).toBe(
      true,
    );
    expect(mocks.remove).not.toHaveBeenCalled();
  });
});
