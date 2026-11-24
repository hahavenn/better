/**
 * Notes space tests.
 *
 * @module-tag space/notes
 */

import { mountSuspended } from "@nuxt/test-utils/runtime";
import { flushPromises } from "@vue/test-utils";
import { beforeEach, describe, expect, it, vi } from "vitest";

import themePalette from "~~/tests/nuxt/helpers/themePalette.js";

import useSelectionStore from "~/stores/selection/index.js";
import useNotesUiStore from "~/stores/spaces/values/notes/ui.js";

import NotesMore from "~/components/spaces/more/notes/index.vue";
import UiButton from "~/components/ui/Button/UiButton.vue";
import UiCheckbox from "~/components/ui/Checkbox/UiCheckbox.vue";
import UiDivider from "~/components/ui/Divider/UiDivider.vue";
import UiIcon from "~/components/ui/Icon/UiIcon.vue";

const mocks = vi.hoisted(() => ({
  activeSpace: {
    value: {
      id: "space-id",
    },
  },
  fetchFull: vi.fn(),
  fullSpace: {
    value: {
      settings: {
        defaultExpanded: true,
        deleteNoteItemsWithoutConfirm: false,
        deleteNotesWithoutConfirm: false,
        progressBar: false,
      },
      values: [
        {
          id: "first-note",
        },
        {
          id: "second-note",
        },
      ],
    },
  },
  isDesktop: {
    __v_isRef: true,
    value: true,
  },
  track: vi.fn(async (operation: () => unknown) => operation()),
  update: vi.fn(),
}));

vi.mock("~/stores/spaces/index.ts", () => ({
  default: () => ({
    fetchFull: mocks.fetchFull,
    update: mocks.update,
  }),
}));
vi.mock("~/composables/useActiveSpace.js", () => ({
  default: () => mocks.activeSpace,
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
vi.mock("~/composables/useNotesFullSpace.js", () => ({
  default: () => mocks.fullSpace,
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
    mocks.fullSpace.value.settings.deleteNotesWithoutConfirm = false;
    mocks.fullSpace.value.values = [
      {
        id: "first-note",
      },
      {
        id: "second-note",
      },
    ];
    mocks.isDesktop.value = true;
    useSelectionStore().reset();
    useNotesUiStore().reset();
  });

  it("labels and separates the note actions and settings sections", async () => {
    const wrapper = await mountSuspended(NotesMore);
    const headings = wrapper.findAll("strong");
    const select = wrapper.get('[data-action-log="note.selection.start"]');
    const selectAll = wrapper.get(
      '[data-action-log="note.selection.selectAll"]',
    );
    const collapseAll = wrapper.get('[data-action-log="note.collapseAll"]');
    const expandAll = wrapper.get('[data-action-log="note.expandAll"]');
    const deleteAll = wrapper.get('[data-action-log="note.deleteAll.request"]');
    const divider = wrapper.getComponent(UiDivider);

    expect(headings.map((heading) => heading.text())).toEqual([
      "Note actions",
      "Note settings",
    ]);
    expect(select.element.nextElementSibling).toBe(selectAll.element);
    expect(selectAll.element.nextElementSibling).toBe(collapseAll.element);
    expect(collapseAll.element.nextElementSibling).toBe(expandAll.element);
    expect(expandAll.element.nextElementSibling).toBe(deleteAll.element);
    expect(deleteAll.element.nextElementSibling).toBe(divider.element);
    expect(divider.element.nextElementSibling).toBe(headings[1]?.element);
    expect(deleteAll.text()).toContain("Delete all notes");
    expect(
      wrapper
        .findAllComponents(UiButton)
        .find(
          (button) =>
            button.attributes("data-action-log") === "note.deleteAll.request",
        )
        ?.props("icon"),
    ).toEqual({
      icon: "delete_sweep",
      palette: "red",
      state: "active",
      fixedState: true,
    });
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

  it("selects all notes and ends selection mode when clearing them", async () => {
    const selectionStore = useSelectionStore();
    const wrapper = await mountSuspended(NotesMore);
    const selectAll = wrapper.get(
      '[data-action-log="note.selection.selectAll"]',
    );

    expect(selectAll.text()).toContain("Select all");
    await selectAll.trigger("click");

    expect(selectionStore.isActive).toBe(true);
    expect(selectionStore.selectedIds).toEqual([
      "first-note",
      "second-note",
    ]);
    expect(wrapper.emitted("close")).toHaveLength(1);

    const clearSelection = wrapper.get(
      '[data-action-log="note.selection.clearAll"]',
    );
    expect(clearSelection.text()).toContain("Clear selection");
    await clearSelection.trigger("click");

    expect(selectionStore.isActive).toBe(false);
    expect(selectionStore.selectedIds).toEqual([]);
    expect(wrapper.emitted("close")).toHaveLength(2);
  });

  it("fills a partial note selection", async () => {
    const selectionStore = useSelectionStore();
    selectionStore.activate();
    selectionStore.select("first-note");
    const wrapper = await mountSuspended(NotesMore);

    await wrapper
      .get('[data-action-log="note.selection.selectAll"]')
      .trigger("click");

    expect(selectionStore.selectedIds).toEqual([
      "first-note",
      "second-note",
    ]);
  });

  it("requests collapsing and expanding every note without an API call", async () => {
    const wrapper = await mountSuspended(NotesMore);
    const uiStore = useNotesUiStore();

    await wrapper.get('[data-action-log="note.collapseAll"]').trigger("click");

    expect(uiStore.expansionRequest).toEqual({
      expanded: false,
      sequence: 1,
    });
    expect(wrapper.emitted("close")).toHaveLength(1);

    await wrapper.get('[data-action-log="note.expandAll"]').trigger("click");

    expect(uiStore.expansionRequest).toEqual({
      expanded: true,
      sequence: 2,
    });
    expect(wrapper.emitted("close")).toHaveLength(2);
    expect(mocks.update).not.toHaveBeenCalled();
  });

  it("requests delete-all confirmation and closes the menu", async () => {
    mocks.fullSpace.value.settings.deleteNotesWithoutConfirm = true;
    const wrapper = await mountSuspended(NotesMore);
    const uiStore = useNotesUiStore();

    await wrapper
      .get('[data-action-log="note.deleteAll.request"]')
      .trigger("click");

    expect(uiStore.isDeleteAllDialogOpen).toBe(true);
    expect(wrapper.emitted("close")).toHaveLength(1);
  });

  it("disables delete-all for an empty space", async () => {
    mocks.fullSpace.value.values = [];
    const wrapper = await mountSuspended(NotesMore);
    const deleteAll = wrapper.get('[data-action-log="note.deleteAll.request"]');

    expect(deleteAll.attributes()).toHaveProperty("disabled");
    await deleteAll.trigger("click");

    expect(useNotesUiStore().isDeleteAllDialogOpen).toBe(false);
    expect(wrapper.emitted("close")).toBeUndefined();
  });

  it("persists only the toggled setting and refreshes the space", async () => {
    const wrapper = await mountSuspended(NotesMore);

    wrapper
      .findAllComponents(UiCheckbox)[0]
      ?.vm.$emit("update:modelValue", true);
    await flushPromises();

    expect(mocks.update).toHaveBeenCalledWith("space-id", {
      settings: {
        progressBar: true,
      },
    });
    expect(mocks.fetchFull).toHaveBeenCalledWith("space-id", {
      onError: "warning",
    });
  });

  it("keeps collapse-on-open available outside desktop while hiding drag mode", async () => {
    mocks.isDesktop.value = false;
    const wrapper = await mountSuspended(NotesMore);

    expect(
      wrapper
        .find('[data-action-log="space.settings.defaultExpanded.toggle"]')
        .exists(),
    ).toBe(true);
    expect(
      wrapper.find('[data-action-log="note.dragMode.toggle"]').exists(),
    ).toBe(false);
    expect(wrapper.findAllComponents(UiCheckbox)).toHaveLength(4);

    wrapper
      .findAllComponents(UiCheckbox)[1]
      ?.vm.$emit("update:modelValue", true);
    await flushPromises();

    expect(mocks.update).toHaveBeenCalledWith("space-id", {
      settings: {
        defaultExpanded: false,
      },
    });
  });

  it("persists each deletion confirmation setting independently", async () => {
    const wrapper = await mountSuspended(NotesMore);
    const checkboxes = wrapper.findAllComponents(UiCheckbox);

    expect(checkboxes[2]?.props("label")).toBe(
      "Delete individual and selected notes without confirmation",
    );

    checkboxes[2]?.vm.$emit("update:modelValue", true);
    await flushPromises();
    checkboxes[3]?.vm.$emit("update:modelValue", true);
    await flushPromises();

    expect(mocks.update).toHaveBeenNthCalledWith(1, "space-id", {
      settings: {
        deleteNotesWithoutConfirm: true,
      },
    });
    expect(mocks.update).toHaveBeenNthCalledWith(2, "space-id", {
      settings: {
        deleteNoteItemsWithoutConfirm: true,
      },
    });
    expect(
      wrapper
        .find(
          '[data-action-log="space.settings.deleteNotesWithoutConfirm.toggle"]',
        )
        .exists(),
    ).toBe(true);
    expect(
      wrapper
        .find(
          '[data-action-log="space.settings.deleteNoteItemsWithoutConfirm.toggle"]',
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
  it("themes transparent menu actions and settings but keeps Delete all red", async () => {
    const theme = themePalette("blue");
    const wrapper = await mountSuspended(NotesMore, {
      global: {
        provide: theme.provide,
      },
    });
    const buttons = wrapper.findAllComponents(UiButton);
    const remove = buttons.find(
      (button) =>
        button.attributes("data-action-log") === "note.deleteAll.request",
    );
    expect(remove?.props()).toMatchObject({
      palette: "red",
      useThematicPalette: false,
      noBackground: true,
      disabled: false,
    });
    for (const button of buttons.filter((candidate) => candidate !== remove)) {
      expect(button.props()).toMatchObject({
        useThematicPalette: true,
        noBackground: true,
      });
    }
    for (const checkbox of wrapper.findAllComponents(UiCheckbox)) {
      expect(checkbox.props()).toMatchObject({
        useThematicPalette: true,
        noBackground: true,
      });
    }
    expect(wrapper.getComponent(UiDivider).props("useThematicPalette")).toBe(
      true,
    );
    theme.palette.value = "forest";
    await wrapper.vm.$nextTick();
    expect(remove?.getComponent(UiIcon).props("palette")).toBe("red");
    expect(buttons[0]?.getComponent(UiIcon).props("palette")).toBe("forest");
    wrapper.unmount();
    mocks.fullSpace.value.values = [];
    const empty = await mountSuspended(NotesMore, {
      global: {
        provide: theme.provide,
      },
    });
    expect(
      empty.get('[data-action-log="note.deleteAll.request"]').attributes(),
    ).toHaveProperty("disabled");
    empty.unmount();
  });
});
