import { mountSuspended } from "@nuxt/test-utils/runtime";
import { flushPromises } from "@vue/test-utils";
import { beforeEach, describe, expect, it, vi } from "vitest";

import useSelectionStore from "~/stores/selection/index.js";
import useNotesUiStore from "~/stores/workspaces/values/notes/ui.js";

import UiCheckbox from "~/components/ui/Checkbox/UiCheckbox.vue";
import UiDivider from "~/components/ui/Divider/UiDivider.vue";
import NotesMore from "~/components/workspaces/more/notes/index.vue";

const mocks = vi.hoisted(() => ({
  activeWorkspace: {
    value: {
      id: "workspace-id",
    },
  },
  fetchFull: vi.fn(),
  fullWorkspace: {
    value: {
      settings: {
        defaultExpanded: true,
        deleteNoteValuesWithoutConfirm: false,
        deleteNotesWithoutConfirm: false,
        progressBar: false,
      },
    },
  },
  isDesktop: {
    value: true,
  },
  track: vi.fn(async (operation: () => unknown) => operation()),
  update: vi.fn(),
}));

vi.mock("~/stores/workspaces/index.ts", () => ({
  default: () => ({
    fetchFull: mocks.fetchFull,
    update: mocks.update,
  }),
}));
vi.mock("~/composables/useActiveWorkspace.js", () => ({
  default: () => mocks.activeWorkspace,
}));
vi.mock("~/composables/useBreakpoints.ts", () => ({
  default: () => ({
    isDesktop: mocks.isDesktop,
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

describe("NotesMore", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.update.mockResolvedValue({
      ok: true,
    });
    mocks.fetchFull.mockResolvedValue({
      ok: true,
    });
    mocks.isDesktop.value = true;
    useSelectionStore().reset();
    useNotesUiStore().isNoteDragging = false;
  });

  it("labels and separates the note actions and settings sections", async () => {
    const wrapper = await mountSuspended(NotesMore);
    const headings = wrapper.findAll("strong");
    const select = wrapper.get('[data-action-log="note.selection.start"]');
    const divider = wrapper.getComponent(UiDivider);

    expect(headings.map((heading) => heading.text())).toEqual([
      "Note actions",
      "Note settings",
    ]);
    expect(select.element.nextElementSibling).toBe(divider.element);
    expect(divider.element.nextElementSibling).toBe(headings[1]?.element);
  });

  it("starts an empty selection session and asks the menu to close", async () => {
    const selectionStore = useSelectionStore();
    selectionStore.select("stale-note");
    const wrapper = await mountSuspended(NotesMore);
    const select = wrapper.get('[data-action-log="note.selection.start"]');

    await select.trigger("click");

    expect(selectionStore.isActive).toBe(true);
    expect(selectionStore.selectedIds).toEqual([]);
    expect(wrapper.emitted("close")).toHaveLength(1);
    expect(select.attributes()).toHaveProperty("disabled");
  });

  it("persists only the toggled setting and refreshes the workspace", async () => {
    const wrapper = await mountSuspended(NotesMore);

    wrapper
      .findAllComponents(UiCheckbox)[0]
      ?.vm.$emit("update:modelValue", true);
    await flushPromises();

    expect(mocks.update).toHaveBeenCalledWith("workspace-id", {
      settings: {
        progressBar: true,
      },
    });
    expect(mocks.fetchFull).toHaveBeenCalledWith("workspace-id", {
      onError: "warning",
    });
  });

  it("persists each deletion confirmation setting independently", async () => {
    const wrapper = await mountSuspended(NotesMore);
    const checkboxes = wrapper.findAllComponents(UiCheckbox);

    checkboxes[2]?.vm.$emit("update:modelValue", true);
    await flushPromises();
    checkboxes[3]?.vm.$emit("update:modelValue", true);
    await flushPromises();

    expect(mocks.update).toHaveBeenNthCalledWith(1, "workspace-id", {
      settings: {
        deleteNotesWithoutConfirm: true,
      },
    });
    expect(mocks.update).toHaveBeenNthCalledWith(2, "workspace-id", {
      settings: {
        deleteNoteValuesWithoutConfirm: true,
      },
    });
    expect(
      wrapper
        .find(
          '[data-action-log="workspace.settings.deleteNotesWithoutConfirm.toggle"]',
        )
        .exists(),
    ).toBe(true);
    expect(
      wrapper
        .find(
          '[data-action-log="workspace.settings.deleteNoteValuesWithoutConfirm.toggle"]',
        )
        .exists(),
    ).toBe(true);
  });

  it("does not refresh after a failed settings update", async () => {
    mocks.update.mockResolvedValue({
      ok: false,
    });
    const wrapper = await mountSuspended(NotesMore);

    wrapper
      .findAllComponents(UiCheckbox)[2]
      ?.vm.$emit("update:modelValue", true);
    await flushPromises();

    expect(mocks.fetchFull).not.toHaveBeenCalled();
  });

  it("toggles drag mode locally without an API request", async () => {
    const wrapper = await mountSuspended(NotesMore);

    wrapper
      .findAllComponents(UiCheckbox)[4]
      ?.vm.$emit("update:modelValue", true);
    await wrapper.vm.$nextTick();

    expect(useNotesUiStore().isNoteDragging).toBe(true);
    expect(mocks.update).not.toHaveBeenCalled();
  });
});
