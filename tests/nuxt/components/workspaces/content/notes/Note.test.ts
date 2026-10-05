import { mountSuspended } from "@nuxt/test-utils/runtime";
import { flushPromises } from "@vue/test-utils";
import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  notesDragAndDropKey,
  notesRefreshKey,
} from "~/components/workspaces/content/notes/provideInject.js";

import UiCheckbox from "~/components/ui/Checkbox/UiCheckbox.vue";
import UiDropdown from "~/components/ui/Dropdown/UiDropdown.vue";
import UiEditableField from "~/components/ui/EditableField/UiEditableField.vue";
import UiInput from "~/components/ui/Input/UiInput.vue";
import Note from "~/components/workspaces/content/notes/Note.vue";

const mocks = vi.hoisted(() => ({
  activeBreakpoint: {
    __v_isRef: true,
    value: "desktop",
  },
  activeWorkspace: {
    value: {
      id: "workspace-id",
    },
  },
  createValue: vi.fn(),
  duplicate: vi.fn(),
  fullWorkspace: {
    value: {
      settings: {
        defaultExpanded: true,
        deleteWithoutConfirm: false,
      },
    },
  },
  isDesktop: {
    value: true,
  },
  isMobile: {
    value: false,
  },
  remove: vi.fn(),
  track: vi.fn(async (operation: () => unknown) => operation()),
  update: vi.fn(),
}));

vi.mock("~/stores/workspaces/values/notes/index.ts", () => ({
  default: () => ({
    duplicate: mocks.duplicate,
    remove: mocks.remove,
    update: mocks.update,
  }),
}));
vi.mock("~/stores/workspaces/values/notes/values/notesValues.js", () => ({
  default: () => ({
    create: mocks.createValue,
  }),
}));
vi.mock("~/composables/useActiveWorkspace.js", () => ({
  default: () => mocks.activeWorkspace,
}));
vi.mock("~/composables/useBreakpoints.ts", () => ({
  default: () => ({
    active: mocks.activeBreakpoint,
    isDesktop: mocks.isDesktop,
    isMobile: mocks.isMobile,
  }),
}));
vi.mock("~/composables/useContainerLoading.ts", () => ({
  default: () => ({
    track: mocks.track,
  }),
}));
vi.mock("~/composables/useNotesFullWorkspace.js", () => ({
  default: () => mocks.fullWorkspace,
}));

const NOTE = {
  afterId: null,
  canBeComplete: true,
  createdAt: "2026-01-01T00:00:00.000Z",
  id: "note-id",
  name: "Tasks",
  updatedAt: "2026-01-01T00:00:00.000Z",
  values: [],
  workspaceId: "workspace-id",
};

describe("Note", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.createValue.mockResolvedValue({
      ok: true,
    });
    mocks.update.mockResolvedValue({
      ok: true,
    });
  });

  async function mountNote(refresh = vi.fn()) {
    const wrapper = await mountSuspended(Note, {
      global: {
        provide: {
          [notesDragAndDropKey as symbol]: {
            draggedNoteId: {
              __v_isRef: true,
              value: null,
            },
          },
          [notesRefreshKey as symbol]: refresh,
        },
      },
      props: {
        note: NOTE,
      },
    });
    return {
      refresh,
      wrapper,
    };
  }

  it("saves a cleared name as null and refreshes", async () => {
    const { refresh, wrapper } = await mountNote();

    wrapper.findComponent(UiEditableField).vm.$emit("save", "");
    await flushPromises();

    expect(mocks.update).toHaveBeenCalledWith("workspace-id", "note-id", {
      name: null,
    });
    expect(refresh).toHaveBeenCalledOnce();
  });

  it("persists the completable setting", async () => {
    const { wrapper } = await mountNote();

    wrapper.findComponent(UiDropdown).vm.$emit("update:modelValue", true);
    await wrapper.find('button[aria-haspopup="true"]').trigger("click");
    await wrapper.vm.$nextTick();
    wrapper.findComponent(UiCheckbox).vm.$emit("update:modelValue", false);
    await flushPromises();

    expect(mocks.update).toHaveBeenCalledWith("workspace-id", "note-id", {
      canBeComplete: false,
    });
  });

  it("creates a trimmed text value and refreshes", async () => {
    const { refresh, wrapper } = await mountNote();
    const addButton = wrapper.findAll("button").at(-1);

    await addButton?.trigger("click");
    const input = wrapper.findComponent(UiInput);
    input.vm.$emit("update:modelValue", "  New value  ");
    input.vm.$emit("enter");
    await flushPromises();

    expect(mocks.createValue).toHaveBeenCalledWith("workspace-id", "note-id", [
      expect.objectContaining({
        complete: false,
        noteId: "note-id",
        type: "text",
        value: "New value",
      }),
    ]);
    expect(refresh).toHaveBeenCalledOnce();
  });
});
