/**
 * Notes space tests.
 *
 * @module-tag space/notes
 */

import { mockNuxtImport, mountSuspended } from "@nuxt/test-utils/runtime";
import { enableAutoUnmount, flushPromises } from "@vue/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { NoteBaseWithItems } from "~~/shared/types/spaces/values/notes/index.js";

import themePalette from "~~/tests/nuxt/helpers/themePalette.js";

import useSelectionStore from "~/stores/selection/index.js";
import useNotesUiStore from "~/stores/spaces/values/notes/ui.js";

import {
  notesDragAndDropKey,
  notesRefreshKey,
} from "~/components/spaces/content/notes/provideInject.js";
import { ActiveSpaceDeleteActionRegistrationKey } from "~/components/spaces/provideInject.js";

import SelectionActions from "~/components/shared/SelectionActions/SelectionActions.vue";
import MediaReview from "~/components/spaces/content/notes/attachments/MediaReview.vue";
import Note from "~/components/spaces/content/notes/Note.vue";
import NoteItem from "~/components/spaces/content/notes/NoteItem.vue";
import UiButton from "~/components/ui/Button/UiButton.vue";
import UiCheckbox from "~/components/ui/Checkbox/UiCheckbox.vue";
import UiConfirmDialog from "~/components/ui/ConfirmDialog/UiConfirmDialog.vue";
import UiDivider from "~/components/ui/Divider/UiDivider.vue";
import UiDropdown from "~/components/ui/Dropdown/UiDropdown.vue";
import UiEditableField from "~/components/ui/EditableField/UiEditableField.vue";
import UiIcon from "~/components/ui/Icon/UiIcon.vue";
import UiInput from "~/components/ui/Input/UiInput.vue";
import UiPaletteGrid from "~/components/ui/PaletteGrid/UiPaletteGrid.vue";

enableAutoUnmount(afterEach);

const mocks = vi.hoisted(() => ({
  enqueue: vi.fn(),
  activeBreakpoint: {
    __v_isRef: true,
    value: "desktop",
  },
  activeSpace: {
    value: {
      id: "space-id",
    },
  },
  copy: vi.fn(),
  copyManyItems: vi.fn(),
  createItem: vi.fn(),
  duplicate: vi.fn(),
  duplicateManyItems: vi.fn(),
  fullSpace: {
    value: {
      settings: {
        defaultExpanded: true,
        deleteNoteItemsWithoutConfirm: true,
        deleteNotesWithoutConfirm: false,
      },
    },
  },
  isDesktop: {
    __v_isRef: true,
    value: true,
  },
  isMobile: {
    __v_isRef: true,
    value: false,
  },
  move: vi.fn(),
  moveManyItems: vi.fn(),
  navigateTo: vi.fn(),
  remove: vi.fn(),
  removeManyItems: vi.fn(),
  resetCreation: vi.fn(),
  setPostAction: vi.fn(),
  setPreset: vi.fn(),
  showToast: vi.fn(),
  track: vi.fn((operation: () => unknown) => Promise.resolve(operation())),
  update: vi.fn(),
  spaces: {
    __v_isRef: true,
    value: [],
  } as {
    __v_isRef: true;
    value: Array<{
      id: string;
      name: string | null;
      type: string;
    }>;
  },
}));

vi.mock("~/stores/spaces/values/notes/recordings/index.js", () => ({
  default: () => ({
    records: [],
    current: null,
    restore: vi.fn(),
    leaveNote: vi.fn(),
    focusNote: vi.fn(),
    updateDestination: vi.fn(),
  }),
}));

vi.mock("~/stores/uploads/index.js", () => ({
  default: () => ({
    tasks: [],
    enqueue: mocks.enqueue,
    isOpen: false,
  }),
}));

mockNuxtImport("navigateTo", () => mocks.navigateTo);
mockNuxtImport("useLocalePath", () => () => (path: string) => `/en${path}`);

vi.mock("~/stores/spaces/values/notes/index.ts", () => ({
  default: () => ({
    copy: mocks.copy,
    duplicate: mocks.duplicate,
    move: mocks.move,
    remove: mocks.remove,
    update: mocks.update,
  }),
}));
vi.mock("~/stores/spaces/index.js", () => ({
  default: () => ({
    getFull: vi.fn(),
    spaces: mocks.spaces,
  }),
}));
vi.mock("~/stores/spaces/creation.js", () => ({
  default: () => ({
    reset: mocks.resetCreation,
    setPostAction: mocks.setPostAction,
    setPreset: mocks.setPreset,
  }),
}));
vi.mock("~/stores/spaces/values/notes/items/noteItems.js", () => ({
  default: () => ({
    copyMany: mocks.copyManyItems,
    create: mocks.createItem,
    duplicateMany: mocks.duplicateManyItems,
    moveMany: mocks.moveManyItems,
    removeMany: mocks.removeManyItems,
  }),
}));
vi.mock("~/composables/useActiveSpace.js", () => ({
  default: () => mocks.activeSpace,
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
vi.mock("~/composables/useNotesFullSpace.js", () => ({
  default: () => mocks.fullSpace,
}));
vi.mock("~/composables/useToast.js", () => ({
  default: () => ({
    show: mocks.showToast,
  }),
}));

const NOTE = {
  afterId: null,
  canBeComplete: true,
  palette: null,
  createdAt: "2026-01-01T00:00:00.000Z",
  id: "note-id",
  name: "Tasks",
  updatedAt: "2026-01-01T00:00:00.000Z",
  items: [],
  spaceId: "space-id",
};

const NOTE_ITEM = {
  complete: false,
  createdAt: "2026-01-01T00:00:00.000Z",
  id: "item-id",
  noteId: "note-id",
  file: null,
  fileId: null,
  type: "text" as const,
  updatedAt: "2026-01-01T00:00:00.000Z",
  value: "First item",
};

let registeredDeleteAction: (() => boolean) | undefined;

describe("Note", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useSelectionStore().reset();
    useNotesUiStore().reset();
    registeredDeleteAction = undefined;
    mocks.activeBreakpoint.value = "desktop";
    mocks.fullSpace.value.settings.defaultExpanded = true;
    mocks.isDesktop.value = true;
    mocks.isMobile.value = false;
    mocks.fullSpace.value.settings.deleteNotesWithoutConfirm = false;
    mocks.createItem.mockResolvedValue({
      ok: true,
    });
    mocks.copyManyItems.mockResolvedValue({
      data: [],
      ok: true,
    });
    mocks.duplicateManyItems.mockResolvedValue({
      data: [],
      ok: true,
    });
    mocks.moveManyItems.mockResolvedValue({
      data: [],
      ok: true,
    });
    mocks.removeManyItems.mockResolvedValue({
      data: undefined,
      ok: true,
    });
    mocks.copy.mockResolvedValue({
      data: NOTE,
      ok: true,
    });
    mocks.move.mockResolvedValue({
      data: {
        ...NOTE,
        spaceId: "target-id",
      },
      ok: true,
    });
    mocks.navigateTo.mockResolvedValue(undefined);
    mocks.remove.mockResolvedValue({
      ok: true,
    });
    mocks.update.mockResolvedValue({
      ok: true,
    });
    mocks.spaces.value = [
      {
        id: "space-id",
        name: "Current space",
        type: "notes",
      },
      {
        id: "target-id",
        name: "Target space",
        type: "notes",
      },
      {
        id: "other-type-id",
        name: "Other type",
        type: "other",
      },
    ];
  });

  afterEach(() => {
    document.body.innerHTML = "";
  });

  async function mountNote(
    refresh = vi.fn(),
    note: NoteBaseWithItems = NOTE,
    selection: {
      active?: boolean;
      ids?: string[];
    } = {},
    provide: Record<symbol, unknown> = {},
  ) {
    const wrapper = await mountSuspended(Note, {
      attachTo: document.body,
      global: {
        stubs: {
          MediaReview: true,
        },
        provide: {
          ...provide,
          [ActiveSpaceDeleteActionRegistrationKey as symbol]: (
            deleteAction: () => boolean,
          ) => {
            registeredDeleteAction = deleteAction;

            return () => {
              if (registeredDeleteAction === deleteAction) {
                registeredDeleteAction = undefined;
              }
            };
          },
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
        itemSelectionActive: selection.active ?? false,
        note,
        selectedItemIds: selection.ids ?? [],
      },
    });
    return {
      refresh,
      wrapper,
    };
  }

  async function __openPalette(
    wrapper: Awaited<ReturnType<typeof mountNote>>["wrapper"],
  ) {
    await wrapper.get('[data-action-log="note.menu.toggle"]').trigger("click");
    const action = wrapper
      .findAll("button")
      .find((button) => button.text() === "Color");
    expect(action).toBeDefined();
    await action?.trigger("click");
    await flushPromises();
    expect(wrapper.getComponent(UiDropdown).props("fitContent")).toBe(true);
  }

  it("follows theme changes until an own palette is selected and resets inheritance through the theme action", async () => {
    const theme = themePalette("blue");
    const { wrapper } = await mountNote(
      undefined,
      {
        ...NOTE,
        palette: "red",
      },
      {},
      theme.provide,
    );
    const expand = () =>
      wrapper
        .findAllComponents(UiButton)
        .find(
          (button) =>
            button.attributes("data-action-log") === "note.expand.toggle",
        );
    expect(expand()?.getComponent(UiIcon).props("palette")).toBe("red");
    theme.palette.value = "forest";
    await wrapper.vm.$nextTick();
    expect(expand()?.getComponent(UiIcon).props("palette")).toBe("red");
    await __openPalette(wrapper);
    expect(wrapper.getComponent(UiPaletteGrid).props("selected")).toBe("red");
    expect(document.activeElement?.getAttribute("aria-label")).toBe("Red");
    const reset = wrapper
      .findAll("button")
      .find((button) => button.text() === "Theme color");
    expect(reset?.attributes("aria-pressed")).toBe("false");
    await reset?.trigger("click");
    await flushPromises();
    expect(mocks.update).toHaveBeenCalledWith("space-id", "note-id", {
      palette: null,
    });
    expect(expand()?.getComponent(UiIcon).props("palette")).toBe("forest");
    theme.palette.value = "blue";
    await wrapper.vm.$nextTick();
    expect(expand()?.getComponent(UiIcon).props("palette")).toBe("blue");
  });

  it("closes an unchanged inherited choice without saving and restores focus on Back", async () => {
    const { wrapper } = await mountNote();
    await __openPalette(wrapper);
    expect(document.activeElement?.textContent?.trim()).toBe("Theme color");
    const back = wrapper
      .findAll("button")
      .find((button) => button.text() === "Back");
    await back?.trigger("click");
    await flushPromises();
    expect(wrapper.getComponent(UiDropdown).props("fitContent")).toBe(false);
    expect(document.activeElement?.textContent?.trim()).toBe("Color");
    await wrapper
      .findAll("button")
      .find((button) => button.text() === "Color")
      ?.trigger("click");
    await flushPromises();
    await wrapper
      .findAll("button")
      .find((button) => button.text() === "Theme color")
      ?.trigger("click");
    await flushPromises();
    expect(mocks.update).not.toHaveBeenCalled();
    expect(
      wrapper
        .get('[data-action-log="note.menu.toggle"]')
        .attributes("aria-expanded"),
    ).toBe("false");
  });

  it("previews the saved palette, closes the picker and blocks duplicate choices until refresh", async () => {
    let finish: ((value: { ok: true }) => void) | undefined;
    mocks.update.mockReturnValueOnce(
      new Promise((resolve) => {
        finish = resolve;
      }),
    );
    const { wrapper, refresh } = await mountNote();
    await __openPalette(wrapper);
    const grid = wrapper.getComponent(UiPaletteGrid);
    await wrapper.get('button[aria-label="Forest"]').trigger("click");
    const menu = wrapper.get('[data-action-log="note.menu.toggle"]');
    expect(menu.attributes("aria-expanded")).toBe("false");
    expect(menu.attributes("aria-busy")).toBe("true");
    expect(menu.attributes()).toHaveProperty("disabled");
    grid.vm.$emit("select", "blue");
    expect(mocks.update).toHaveBeenCalledExactlyOnceWith(
      "space-id",
      "note-id",
      {
        palette: "forest",
      },
    );
    finish?.({
      ok: true,
    });
    await flushPromises();
    expect(refresh).toHaveBeenCalledOnce();
    expect(menu.attributes()).not.toHaveProperty("disabled");
    await __openPalette(wrapper);
    expect(wrapper.getComponent(UiPaletteGrid).props("selected")).toBe(
      "forest",
    );
  });

  it("restores the previous palette after a rejected save and permits a retry", async () => {
    mocks.update.mockResolvedValueOnce({
      ok: false,
      error: {
        code: 500,
        cancelled: false,
      },
    });
    const { wrapper, refresh } = await mountNote(undefined, {
      ...NOTE,
      palette: "blue",
    });
    await __openPalette(wrapper);
    await wrapper.get('button[aria-label="Forest"]').trigger("click");
    await flushPromises();
    expect(refresh).not.toHaveBeenCalled();
    await __openPalette(wrapper);
    expect(wrapper.getComponent(UiPaletteGrid).props("selected")).toBe("blue");
    expect(document.activeElement?.getAttribute("aria-label")).toBe("Blue");
    await wrapper.get('button[aria-label="Forest"]').trigger("click");
    await flushPromises();
    expect(refresh).toHaveBeenCalledOnce();
  });

  it.each([
    "replace",
    "unmount",
  ] as const)(
    "ignores a late palette completion after owner %s",
    async (operation) => {
      let finish: ((value: { ok: true }) => void) | undefined;
      mocks.update.mockReturnValueOnce(
        new Promise((resolve) => {
          finish = resolve;
        }),
      );
      const { wrapper, refresh } = await mountNote();
      await __openPalette(wrapper);
      await wrapper.get('button[aria-label="Red"]').trigger("click");
      if (operation === "replace") {
        await wrapper.setProps({
          note: {
            ...NOTE,
            id: "different-note",
            palette: "blue",
          },
        });
      } else {
        wrapper.unmount();
      }
      finish?.({
        ok: true,
      });
      await flushPromises();
      expect(refresh).not.toHaveBeenCalled();
    },
  );

  it("keeps the decorative header divider in empty, expanded and collapsed notes", async () => {
    const { wrapper } = await mountNote();
    const divider = wrapper.getComponent(UiDivider);

    expect(divider.props()).toMatchObject({
      orientation: "horizontal",
      palette: "neutral",
      thickness: "--s-1",
    });
    expect(divider.attributes("aria-hidden")).toBe("true");
    expect(
      wrapper.find('[data-action-log="note.expand.toggle"]').exists(),
    ).toBe(true);

    await wrapper.setProps({
      note: {
        ...NOTE,
        items: [
          NOTE_ITEM,
        ],
      },
    });
    const expand = wrapper.get('[data-action-log="note.expand.toggle"]');
    const expandedLabel = expand.attributes("aria-label");

    expect(expandedLabel).toBeTruthy();
    expect(wrapper.getComponent(UiDivider).attributes("aria-hidden")).toBe(
      "true",
    );

    await expand.trigger("click");

    expect(expand.attributes("aria-label")).not.toBe(expandedLabel);
    expect(wrapper.getComponent(UiDivider).attributes("aria-hidden")).toBe(
      "true",
    );
  });

  it("keeps expansion and the note menu in the header and prefers opening downward", async () => {
    const { wrapper } = await mountNote(vi.fn(), {
      ...NOTE,
      items: [
        NOTE_ITEM,
      ],
    });
    const expand = wrapper.get('[data-action-log="note.expand.toggle"]');
    const menu = wrapper.get('[data-action-log="note.menu.toggle"]');
    const add = wrapper.get('[data-action-log="noteItem.create.open"]');

    const header = wrapper.get("header").element;
    expect(header.contains(expand.element)).toBe(true);
    expect(header.contains(menu.element)).toBe(true);
    expect(header.contains(add.element)).toBe(false);
    expect(expand.element.compareDocumentPosition(menu.element)).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    );
    expect(menu.element.compareDocumentPosition(add.element)).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    );
    const noteDropdown = wrapper
      .findAllComponents(UiDropdown)
      .find((dropdown) => dropdown.element.contains(menu.element));
    expect(noteDropdown).toBeDefined();
    expect(noteDropdown?.props("align")).toBe("right");
    expect(noteDropdown?.props("side")).toBe("bottom");
    expect(noteDropdown?.props("useThematicPalette")).toBe(true);

    await menu.trigger("click");

    expect(menu.attributes("aria-expanded")).toBe("true");
    expect(wrapper.find('[data-action-log="note.name.edit"]').exists()).toBe(
      true,
    );
  });

  it("shows a full-card selection control only in selection mode", async () => {
    const selectionStore = useSelectionStore();
    const { wrapper } = await mountNote();

    expect(
      wrapper.find('[data-action-log="note.selection.toggle"]').exists(),
    ).toBe(false);

    selectionStore.activate();
    await wrapper.vm.$nextTick();

    const selection = wrapper.get('[data-action-log="note.selection.toggle"]');

    expect(selection.attributes("role")).toBe("checkbox");
    expect(selection.attributes("aria-label")).toBe("Select note Tasks");
    expect(wrapper.get("li").classes()).toContain("selection_active");

    await selection.trigger("click");

    expect(selectionStore.selectedIds).toEqual([
      "note-id",
    ]);
    expect(wrapper.get("li").classes()).toContain("selected");

    selectionStore.reset();
    await wrapper.vm.$nextTick();

    expect(
      wrapper.find('[data-action-log="note.selection.toggle"]').exists(),
    ).toBe(false);
  });

  it("starts, fills and clears item selection from the note menu", async () => {
    const { wrapper } = await mountNote(vi.fn(), {
      ...NOTE,
      items: [
        NOTE_ITEM,
      ],
    });

    await wrapper.get('[data-action-log="note.menu.toggle"]').trigger("click");
    await wrapper
      .get('[data-action-log="noteItem.selection.start"]')
      .trigger("click");

    expect(wrapper.emitted("itemSelectionStart")).toEqual([
      [
        "note-id",
        false,
      ],
    ]);

    await wrapper.setProps({
      itemSelectionActive: true,
      selectedItemIds: [
        "item-id",
      ],
    });
    expect(wrapper.get("li.note").classes()).toContain("loading_outline");
    expect(wrapper.getComponent(NoteItem).props()).toMatchObject({
      selected: true,
      selectionActive: true,
    });

    await wrapper.get('[data-action-log="note.menu.toggle"]').trigger("click");
    const clear = wrapper.get(
      '[data-action-log="noteItem.selection.clearAll"]',
    );
    expect(clear.text()).toContain("Clear selection");
    await clear.trigger("click");

    expect(wrapper.emitted("itemSelectionReset")).toHaveLength(1);
  });

  it("keeps note controls visible and blocks item creation during selection", async () => {
    const { wrapper } = await mountNote(
      vi.fn(),
      {
        ...NOTE,
        items: [
          NOTE_ITEM,
        ],
      },
      {
        active: true,
        ids: [],
      },
    );

    expect(
      wrapper.find('[data-action-log="note.expand.toggle"]').exists(),
    ).toBe(true);
    expect(
      wrapper
        .findAll('[data-action-log="noteItem.create.open"]')
        .some((button) => button.attributes("disabled") !== undefined),
    ).toBe(true);
  });

  it("duplicates selected items and ends selection only after refresh", async () => {
    const refresh = vi.fn();
    const { wrapper } = await mountNote(
      refresh,
      {
        ...NOTE,
        items: [
          NOTE_ITEM,
        ],
      },
      {
        active: true,
        ids: [
          "item-id",
        ],
      },
    );

    document.body
      .querySelector<HTMLButtonElement>(
        '[data-context-bar] [aria-haspopup="true"]',
      )
      ?.click();
    await flushPromises();
    document.body
      .querySelector<HTMLButtonElement>(
        '[data-action-log="noteItem.selection.duplicate"]',
      )
      ?.click();
    await flushPromises();

    expect(mocks.duplicateManyItems).toHaveBeenCalledWith(
      "space-id",
      "note-id",
      [
        "item-id",
      ],
    );
    expect(refresh).toHaveBeenCalledOnce();
    expect(wrapper.emitted("itemSelectionReset")).toHaveLength(1);
  });

  it("keeps selected items available after a failed bulk action", async () => {
    mocks.duplicateManyItems.mockResolvedValue({
      error: {
        code: 500,
        message: "failure",
      },
      ok: false,
    });
    const { wrapper } = await mountNote(
      vi.fn(),
      {
        ...NOTE,
        items: [
          NOTE_ITEM,
        ],
      },
      {
        active: true,
        ids: [
          "item-id",
        ],
      },
    );

    document.body
      .querySelector<HTMLButtonElement>(
        '[data-context-bar] [aria-haspopup="true"]',
      )
      ?.click();
    await flushPromises();
    document.body
      .querySelector<HTMLButtonElement>(
        '[data-action-log="noteItem.selection.duplicate"]',
      )
      ?.click();
    await flushPromises();

    expect(wrapper.emitted("itemSelectionReset")).toBeUndefined();
    expect(wrapper.props("selectedItemIds")).toEqual([
      "item-id",
    ]);
  });

  it("exposes selected item deletion to SelectionActions", async () => {
    mocks.fullSpace.value.settings.deleteNoteItemsWithoutConfirm = false;
    const refresh = vi.fn();
    const { wrapper } = await mountNote(
      refresh,
      {
        ...NOTE,
        items: [
          NOTE_ITEM,
        ],
      },
      {
        active: true,
        ids: [
          "item-id",
        ],
      },
    );
    const deleteAction = wrapper
      .getComponent(SelectionActions)
      .props("deleteAction");
    if (typeof deleteAction !== "function") {
      throw new Error("Note item selection must expose its Delete action");
    }

    deleteAction();
    await flushPromises();
    expect(document.body.textContent).toContain(
      "Delete selected note items (1)?",
    );

    document.body
      .querySelector<HTMLButtonElement>(
        '[data-action-log="noteItem.selection.delete.confirm"]',
      )
      ?.click();
    await flushPromises();

    expect(mocks.removeManyItems).toHaveBeenCalledWith("space-id", "note-id", [
      "item-id",
    ]);
    expect(refresh).toHaveBeenCalledOnce();
    expect(wrapper.emitted("itemSelectionReset")).toHaveLength(1);
  });

  it("keeps the expanded items at their natural height after their count changes", async () => {
    const { wrapper } = await mountNote(vi.fn(), {
      ...NOTE,
      items: [
        NOTE_ITEM,
      ],
    });
    const itemsList = wrapper.get("ul");
    Object.defineProperty(itemsList.element, "scrollHeight", {
      configurable: true,
      value: 64,
    });

    await wrapper.setProps({
      note: {
        ...NOTE,
        items: [
          NOTE_ITEM,
          {
            ...NOTE_ITEM,
            id: "second-item-id",
          },
        ],
      },
    });

    expect((itemsList.element as HTMLElement).style.maxHeight).toBe("none");
  });

  it.each([
    "mobile",
    "tablet",
    "desktop",
  ] as const)(
    "uses the collapse-on-open setting for the initial %s state",
    async (breakpoint) => {
      mocks.activeBreakpoint.value = breakpoint;
      mocks.isDesktop.value = breakpoint === "desktop";
      mocks.isMobile.value = breakpoint === "mobile";
      mocks.fullSpace.value.settings.defaultExpanded = false;

      const { wrapper: collapsedWrapper } = await mountNote(vi.fn(), {
        ...NOTE,
        items: [
          NOTE_ITEM,
        ],
      });

      expect(
        collapsedWrapper
          .get('[data-action-log="note.expand.toggle"]')
          .attributes("aria-expanded"),
      ).toBe("false");
      collapsedWrapper.unmount();

      mocks.fullSpace.value.settings.defaultExpanded = true;
      const { wrapper: expandedWrapper } = await mountNote(vi.fn(), {
        ...NOTE,
        items: [
          NOTE_ITEM,
        ],
      });

      expect(
        expandedWrapper
          .get('[data-action-log="note.expand.toggle"]')
          .attributes("aria-expanded"),
      ).toBe("true");
    },
  );

  it("reacts to collapse-all and expand-all UI requests", async () => {
    const { wrapper } = await mountNote(vi.fn(), {
      ...NOTE,
      items: [
        NOTE_ITEM,
      ],
    });
    const expandButton = wrapper.get('[data-action-log="note.expand.toggle"]');
    const uiStore = useNotesUiStore();

    expect(expandButton.attributes("aria-expanded")).toBe("true");

    uiStore.setAllExpanded(false);
    await wrapper.vm.$nextTick();

    expect(expandButton.attributes("aria-expanded")).toBe("false");

    uiStore.setAllExpanded(true);
    await wrapper.vm.$nextTick();

    expect(expandButton.attributes("aria-expanded")).toBe("true");
  });

  it("reacts when the same bulk action is repeated after an individual toggle", async () => {
    const { wrapper } = await mountNote(vi.fn(), {
      ...NOTE,
      items: [
        NOTE_ITEM,
      ],
    });
    const expandButton = wrapper.get('[data-action-log="note.expand.toggle"]');
    const uiStore = useNotesUiStore();

    uiStore.setAllExpanded(false);
    await wrapper.vm.$nextTick();
    await expandButton.trigger("click");
    expect(expandButton.attributes("aria-expanded")).toBe("true");

    uiStore.setAllExpanded(false);
    await wrapper.vm.$nextTick();

    expect(expandButton.attributes("aria-expanded")).toBe("false");
  });

  it("saves a cleared name as null and refreshes", async () => {
    const { refresh, wrapper } = await mountNote();

    wrapper.findComponent(UiEditableField).vm.$emit("save", "");
    await flushPromises();

    expect(mocks.update).toHaveBeenCalledWith("space-id", "note-id", {
      name: null,
    });
    expect(refresh).toHaveBeenCalledOnce();
  });

  it("persists the completable setting", async () => {
    const { wrapper } = await mountNote();

    wrapper.findComponent(UiDropdown).vm.$emit("update:modelValue", true);
    await wrapper.find('[data-action-log="note.menu.toggle"]').trigger("click");
    await wrapper.vm.$nextTick();
    wrapper.findComponent(UiCheckbox).vm.$emit("update:modelValue", false);
    await flushPromises();

    expect(mocks.update).toHaveBeenCalledWith("space-id", "note-id", {
      canBeComplete: false,
    });
  });

  it("does not delete immediately when note confirmation is required", async () => {
    const { wrapper } = await mountNote();

    await wrapper.get('[data-action-log="note.menu.toggle"]').trigger("click");
    const deleteButton = wrapper.get('[data-action-log="note.delete.request"]');
    await deleteButton.trigger("pointerdown");
    await deleteButton.trigger("click");
    await flushPromises();

    expect(mocks.remove).not.toHaveBeenCalled();
  });

  it("deletes immediately when note confirmation is disabled", async () => {
    mocks.fullSpace.value.settings.deleteNotesWithoutConfirm = true;
    const { refresh, wrapper } = await mountNote();

    await wrapper.get('[data-action-log="note.menu.toggle"]').trigger("click");
    const deleteButton = wrapper.get('[data-action-log="note.delete.request"]');
    await deleteButton.trigger("pointerdown");
    await deleteButton.trigger("click");
    await flushPromises();

    expect(mocks.remove).toHaveBeenCalledWith("space-id", "note-id");
    expect(refresh).toHaveBeenCalledOnce();
    expect(wrapper.emitted("removed")).toHaveLength(1);
  });

  it("routes Delete from the open note menu without bubbling to the space", async () => {
    const { wrapper } = await mountNote();
    document.body.append(wrapper.element);
    const trigger = wrapper.get('[data-action-log="note.menu.toggle"]');

    await trigger.trigger("click");

    const documentKeydown = vi.fn();
    document.addEventListener("keydown", documentKeydown);
    const event = new KeyboardEvent("keydown", {
      bubbles: true,
      cancelable: true,
      key: "Delete",
    });

    try {
      trigger.element.dispatchEvent(event);
      await wrapper.vm.$nextTick();

      expect(event.defaultPrevented).toBe(true);
      expect(documentKeydown).not.toHaveBeenCalled();
      expect(trigger.attributes("aria-expanded")).toBe("false");
      const deleteDialog = wrapper
        .findAllComponents(UiConfirmDialog)
        .find(
          (dialog) =>
            dialog.props("confirmActionLog") === "note.delete.confirm",
        );
      expect(deleteDialog?.props("modelValue")).toBe(true);
      expect(mocks.remove).not.toHaveBeenCalled();
    } finally {
      document.removeEventListener("keydown", documentKeydown);
      wrapper.unmount();
    }
  });

  it("registers the open note menu as a focus-independent Delete owner", async () => {
    const { wrapper } = await mountNote();

    await wrapper.get('[data-action-log="note.menu.toggle"]').trigger("click");

    expect(registeredDeleteAction?.()).toBe(true);
    await wrapper.vm.$nextTick();

    const deleteDialog = wrapper
      .findAllComponents(UiConfirmDialog)
      .find(
        (dialog) => dialog.props("confirmActionLog") === "note.delete.confirm",
      );
    expect(deleteDialog?.props("modelValue")).toBe(true);
    expect(mocks.remove).not.toHaveBeenCalled();
  });

  it("leaves Delete to the global handler when the note menu is closed", async () => {
    const { wrapper } = await mountNote();
    document.body.append(wrapper.element);
    const trigger = wrapper.get('[data-action-log="note.menu.toggle"]');
    const documentKeydown = vi.fn();
    document.addEventListener("keydown", documentKeydown);
    const event = new KeyboardEvent("keydown", {
      bubbles: true,
      cancelable: true,
      key: "Delete",
    });

    try {
      trigger.element.dispatchEvent(event);
      await wrapper.vm.$nextTick();

      expect(event.defaultPrevented).toBe(false);
      expect(documentKeydown).toHaveBeenCalledOnce();
      const deleteDialog = wrapper
        .findAllComponents(UiConfirmDialog)
        .find(
          (dialog) =>
            dialog.props("confirmActionLog") === "note.delete.confirm",
        );
      expect(deleteDialog?.props("modelValue")).toBe(false);
      expect(mocks.remove).not.toHaveBeenCalled();
    } finally {
      document.removeEventListener("keydown", documentKeydown);
      wrapper.unmount();
    }
  });

  it("keeps repeated Delete from bubbling while immediate note deletion is pending", async () => {
    mocks.fullSpace.value.settings.deleteNotesWithoutConfirm = true;
    const removeRequest = Promise.withResolvers<{
      ok: true;
    }>();
    mocks.remove.mockReturnValueOnce(removeRequest.promise);
    const { wrapper } = await mountNote();
    document.body.append(wrapper.element);
    const trigger = wrapper.get('[data-action-log="note.menu.toggle"]');

    await trigger.trigger("click");

    const documentKeydown = vi.fn();
    document.addEventListener("keydown", documentKeydown);

    try {
      trigger.element.dispatchEvent(
        new KeyboardEvent("keydown", {
          bubbles: true,
          cancelable: true,
          key: "Delete",
        }),
      );
      await wrapper.vm.$nextTick();

      const repeatedEvent = new KeyboardEvent("keydown", {
        bubbles: true,
        cancelable: true,
        key: "Delete",
        repeat: true,
      });
      trigger.element.dispatchEvent(repeatedEvent);

      expect(repeatedEvent.defaultPrevented).toBe(true);
      expect(documentKeydown).not.toHaveBeenCalled();
      expect(mocks.remove).toHaveBeenCalledOnce();

      removeRequest.resolve({
        ok: true,
      });
      await flushPromises();
    } finally {
      document.removeEventListener("keydown", documentKeydown);
      wrapper.unmount();
    }
  });

  it("creates a trimmed text item and refreshes", async () => {
    const { refresh, wrapper } = await mountNote();
    const addButton = wrapper.findAll("button").at(-1);
    const inputElement = wrapper.get("input").element as HTMLInputElement;
    const focusSpy = vi.spyOn(inputElement, "focus");

    await addButton?.trigger("click");
    const input = wrapper.findComponent(UiInput);
    await vi.waitFor(() => expect(focusSpy).toHaveBeenCalled());
    focusSpy.mockClear();
    input.vm.$emit("update:modelValue", "  New item  ");
    input.vm.$emit("enter");
    await flushPromises();

    expect(mocks.createItem).toHaveBeenCalledWith("space-id", "note-id", [
      expect.objectContaining({
        complete: false,
        noteId: "note-id",
        type: "text",
        value: "New item",
      }),
    ]);
    expect(refresh).toHaveBeenCalledOnce();
    expect(focusSpy).toHaveBeenCalled();
  });

  it("focuses the add-item input before scrolling its form into view", async () => {
    const { wrapper } = await mountNote();
    const addButton = wrapper.findAll("button").at(-1);
    const inputElement = wrapper.get("input").element as HTMLInputElement;
    const formElement = wrapper.get("ul form").element as HTMLFormElement;
    const focusSpy = vi.spyOn(inputElement, "focus");
    const scrollSpy = vi.spyOn(formElement, "scrollIntoView");

    await addButton?.trigger("click");
    await vi.waitFor(() => expect(scrollSpy).toHaveBeenCalledOnce());

    expect(focusSpy).toHaveBeenCalled();
    expect(focusSpy.mock.invocationCallOrder[0]).toBeLessThan(
      scrollSpy.mock.invocationCallOrder[0] ?? Number.POSITIVE_INFINITY,
    );
    expect(scrollSpy).toHaveBeenCalledWith({
      behavior: expect.any(String),
      block: "nearest",
    });
  });

  it("shows the bordered create action and only other notes spaces in the copy view", async () => {
    const { wrapper } = await mountNote();

    await wrapper.get('[data-action-log="note.menu.toggle"]').trigger("click");
    await wrapper.get('[data-action-log="note.copy.open"]').trigger("click");

    const createButton = wrapper.get(
      '[data-action-log="note.copy.createSpace"]',
    );
    const targets = wrapper.findAll('[data-action-log="note.copy"]');
    expect(wrapper.text()).toContain("Copy to space");
    expect(createButton.classes()).not.toContain("noBorder");
    expect(targets).toHaveLength(1);
    expect(targets[0]?.text()).toContain("Target space");
    expect(wrapper.text()).not.toContain("Current space");
    expect(wrapper.text()).not.toContain("Other type");
  });

  it("keeps the create action when no target space exists", async () => {
    mocks.spaces.value = [
      {
        id: "space-id",
        name: "Current space",
        type: "notes",
      },
    ];
    const { wrapper } = await mountNote();

    await wrapper.get('[data-action-log="note.menu.toggle"]').trigger("click");
    await wrapper.get('[data-action-log="note.copy.open"]').trigger("click");

    expect(
      wrapper.get('[data-action-log="note.copy.createSpace"]').element.tagName,
    ).toBe("BUTTON");
    expect(wrapper.findAll('[data-action-log="note.copy"]')).toHaveLength(0);
  });

  it("returns to actions with Back and resets the copy view after close", async () => {
    const { wrapper } = await mountNote();
    const trigger = wrapper.get('[data-action-log="note.menu.toggle"]');

    await trigger.trigger("click");
    await wrapper.get('[data-action-log="note.copy.open"]').trigger("click");
    await wrapper.get('[data-action-log="note.copy.back"]').trigger("click");
    expect(wrapper.find('[data-action-log="note.copy"]').exists()).toBe(false);
    expect(wrapper.find('[data-action-log="note.copy.open"]').exists()).toBe(
      true,
    );

    await wrapper.get('[data-action-log="note.copy.open"]').trigger("click");
    await trigger.trigger("click");
    await trigger.trigger("click");

    expect(wrapper.find('[data-action-log="note.copy"]').exists()).toBe(false);
    expect(wrapper.find('[data-action-log="note.copy.open"]').exists()).toBe(
      true,
    );
  });

  it("copies to an existing space, shows success and closes the menu", async () => {
    const { wrapper } = await mountNote();
    await wrapper.get('[data-action-log="note.menu.toggle"]').trigger("click");
    await wrapper.get('[data-action-log="note.copy.open"]').trigger("click");

    await wrapper.get('[data-action-log="note.copy"]').trigger("click");
    await flushPromises();

    expect(mocks.copy).toHaveBeenCalledWith("space-id", "note-id", "target-id");
    expect(mocks.showToast).toHaveBeenCalledWith({
      description: expect.any(String),
      type: "success",
    });
    expect(wrapper.find('[data-action-log="note.copy"]').exists()).toBe(false);
  });

  it("stays in the copy view after a failed request", async () => {
    mocks.copy.mockResolvedValue({
      error: {
        code: 500,
        message: null,
      },
      ok: false,
    });
    const { wrapper } = await mountNote();
    await wrapper.get('[data-action-log="note.menu.toggle"]').trigger("click");
    await wrapper.get('[data-action-log="note.copy.open"]').trigger("click");

    await wrapper.get('[data-action-log="note.copy"]').trigger("click");
    await flushPromises();

    expect(wrapper.find('[data-action-log="note.copy"]').exists()).toBe(true);
    expect(mocks.showToast).not.toHaveBeenCalled();
  });

  it("shows loading on the selected target and blocks repeated copy", async () => {
    let resolveCopy:
      | ((result: { data: typeof NOTE; ok: true }) => void)
      | undefined;
    mocks.copy.mockReturnValue(
      new Promise((resolve) => {
        resolveCopy = resolve;
      }),
    );
    const { wrapper } = await mountNote();
    await wrapper.get('[data-action-log="note.menu.toggle"]').trigger("click");
    await wrapper.get('[data-action-log="note.copy.open"]').trigger("click");
    const target = wrapper.get('[data-action-log="note.copy"]');

    await target.trigger("click");
    await target.trigger("click");

    expect(mocks.copy).toHaveBeenCalledOnce();
    expect(target.attributes("aria-busy")).toBe("true");

    resolveCopy?.({
      data: NOTE,
      ok: true,
    });
    await flushPromises();
  });

  it("stores the note snapshot and navigates to space creation", async () => {
    const { wrapper } = await mountNote();
    await wrapper.get('[data-action-log="note.menu.toggle"]').trigger("click");
    await wrapper.get('[data-action-log="note.copy.open"]').trigger("click");

    await wrapper
      .get('[data-action-log="note.copy.createSpace"]')
      .trigger("click");
    await flushPromises();

    expect(mocks.setPreset).toHaveBeenCalledWith({
      type: "notes",
      values: [
        {
          afterId: null,
          canBeComplete: true,
          palette: null,
          createdAt: null,
          id: null,
          name: "Tasks",
          updatedAt: null,
          items: [],
          spaceId: null,
        },
      ],
    });
    expect(mocks.navigateTo).toHaveBeenCalledWith({
      path: "/en/create",
      query: {
        type: "notes",
      },
    });
  });

  it("clears the preset when creation navigation is cancelled", async () => {
    mocks.navigateTo.mockResolvedValue(false);
    const { wrapper } = await mountNote();
    await wrapper.get('[data-action-log="note.menu.toggle"]').trigger("click");
    await wrapper.get('[data-action-log="note.copy.open"]').trigger("click");

    await wrapper
      .get('[data-action-log="note.copy.createSpace"]')
      .trigger("click");
    await flushPromises();

    expect(mocks.resetCreation).toHaveBeenCalledOnce();
  });

  it("moves to an existing space, refreshes and closes the menu", async () => {
    const { refresh, wrapper } = await mountNote();
    await wrapper.get('[data-action-log="note.menu.toggle"]').trigger("click");
    await wrapper.get('[data-action-log="note.move.open"]').trigger("click");
    expect(wrapper.text()).toContain("Move to space");

    await wrapper.get('[data-action-log="note.move"]').trigger("click");
    await flushPromises();

    expect(mocks.move).toHaveBeenCalledWith("space-id", "note-id", "target-id");
    expect(refresh).toHaveBeenCalledOnce();
    expect(mocks.showToast).toHaveBeenCalledWith({
      description: expect.any(String),
      type: "success",
    });
    expect(wrapper.find('[data-action-log="note.move"]').exists()).toBe(false);
  });

  it("keeps the move view open after a failed request", async () => {
    mocks.move.mockResolvedValue({
      error: {
        code: 500,
        message: null,
      },
      ok: false,
    });
    const { refresh, wrapper } = await mountNote();
    await wrapper.get('[data-action-log="note.menu.toggle"]').trigger("click");
    await wrapper.get('[data-action-log="note.move.open"]').trigger("click");

    await wrapper.get('[data-action-log="note.move"]').trigger("click");
    await flushPromises();

    expect(wrapper.find('[data-action-log="note.move"]').exists()).toBe(true);
    expect(refresh).not.toHaveBeenCalled();
  });

  it("blocks repeated moves while the selected target is loading", async () => {
    let resolveMove:
      | ((result: { data: typeof NOTE; ok: true }) => void)
      | undefined;
    mocks.move.mockReturnValue(
      new Promise((resolve) => {
        resolveMove = resolve;
      }),
    );
    const { wrapper } = await mountNote();
    await wrapper.get('[data-action-log="note.menu.toggle"]').trigger("click");
    await wrapper.get('[data-action-log="note.move.open"]').trigger("click");
    const target = wrapper.get('[data-action-log="note.move"]');

    await target.trigger("click");
    await target.trigger("click");

    expect(mocks.move).toHaveBeenCalledOnce();
    expect(target.attributes("aria-busy")).toBe("true");

    resolveMove?.({
      data: NOTE,
      ok: true,
    });
    await flushPromises();
  });

  it("stores a move intent and navigates to space creation", async () => {
    const { wrapper } = await mountNote();
    await wrapper.get('[data-action-log="note.menu.toggle"]').trigger("click");
    await wrapper.get('[data-action-log="note.move.open"]').trigger("click");

    await wrapper
      .get('[data-action-log="note.move.createSpace"]')
      .trigger("click");
    await flushPromises();

    expect(mocks.setPostAction).toHaveBeenCalledWith({
      data: {
        action: "moveNote",
        noteId: "note-id",
        sourceSpaceId: "space-id",
      },
      type: "notes",
    });
    expect(mocks.setPreset).not.toHaveBeenCalled();
    expect(mocks.navigateTo).toHaveBeenCalledWith({
      path: "/en/create",
      query: {
        type: "notes",
      },
    });
  });
  it("enqueues a multi-file selection without submitting or clearing the text draft", {
    tags: [
      "files",
    ],
  }, async () => {
    const { wrapper } = await mountNote();
    await wrapper
      .get('[data-tutorial-target="notes-add-item"]')
      .trigger("click");
    const draft = wrapper.get('input:not([type="file"])');
    await draft.setValue("Unsubmitted caption");
    const input = wrapper.get('input[type="file"]');
    const files = [
      new File(
        [
          "first",
        ],
        "first.txt",
      ),
      new File(
        [
          "second",
        ],
        "second.txt",
      ),
    ];
    Object.defineProperty(input.element, "files", {
      value: files,
      configurable: true,
    });
    await input.trigger("change");
    expect(mocks.enqueue).toHaveBeenCalledExactlyOnceWith(
      files,
      expect.objectContaining({
        consumer: "notes",
        context: {
          noteId: NOTE.id,
          replacement: null,
          spaceId: NOTE.spaceId,
        },
      }),
    );
    expect((draft.element as HTMLInputElement).value).toBe(
      "Unsubmitted caption",
    );
    expect((input.element as HTMLInputElement).value).toBe("");
    expect(mocks.createItem).not.toHaveBeenCalled();
    wrapper.unmount();
  });

  it("accepts clipboard files but lets normal text paste continue", {
    tags: [
      "files",
    ],
  }, async () => {
    const { wrapper } = await mountNote();
    await wrapper
      .get('[data-tutorial-target="notes-add-item"]')
      .trigger("click");
    const form = wrapper.get('[data-tutorial-target="notes-create-item-form"]');
    const file = new File(
      [
        "photo",
      ],
      "photo.png",
      {
        type: "image/png",
      },
    );
    const paste = new Event("paste", {
      bubbles: true,
      cancelable: true,
    });
    Object.defineProperty(paste, "clipboardData", {
      value: {
        files: [
          file,
        ],
      },
    });
    form.element.dispatchEvent(paste);
    expect(paste.defaultPrevented).toBe(true);
    await flushPromises();
    expect(mocks.enqueue).not.toHaveBeenCalled();
    expect(wrapper.getComponent(MediaReview).props("files")).toEqual([
      file,
    ]);
    mocks.enqueue.mockClear();
    const text = new Event("paste", {
      bubbles: true,
      cancelable: true,
    });
    Object.defineProperty(text, "clipboardData", {
      value: {
        files: [],
      },
    });
    form.element.dispatchEvent(text);
    expect(text.defaultPrevented).toBe(false);
    expect(mocks.enqueue).not.toHaveBeenCalled();
    wrapper.unmount();
  });

  it("accepts dropped originals and ignores file attachment in item selection mode", {
    tags: [
      "files",
    ],
  }, async () => {
    const { wrapper } = await mountNote();
    const original = new File(
      [
        "data",
      ],
      "dropped.bin",
    );
    const drop = new Event("drop", {
      bubbles: true,
      cancelable: true,
    });
    Object.defineProperty(drop, "dataTransfer", {
      value: {
        types: [
          "Files",
        ],
        files: [
          original,
        ],
      },
    });
    wrapper.get("li.note").element.dispatchEvent(drop);
    expect(drop.defaultPrevented).toBe(true);
    expect(mocks.enqueue).toHaveBeenCalledWith(
      [
        original,
      ],
      expect.any(Object),
    );
    mocks.enqueue.mockClear();
    await wrapper.setProps({
      itemSelectionActive: true,
    });
    const ignored = new Event("drop", {
      bubbles: true,
      cancelable: true,
    });
    Object.defineProperty(ignored, "dataTransfer", {
      value: {
        types: [
          "Files",
        ],
        files: [
          original,
        ],
      },
    });
    wrapper.get("li.note").element.dispatchEvent(ignored);
    expect(mocks.enqueue).not.toHaveBeenCalled();
    wrapper.unmount();
  });

  it("shows a decorative gradient only while eligible files hover", {
    tags: [
      "files",
    ],
  }, async () => {
    const { wrapper } = await mountNote();
    const card = wrapper.get("li.note");
    expect(card.find("mask").exists()).toBe(false);

    await card.trigger("dragover", {
      dataTransfer: {
        types: [
          "Files",
        ],
      },
    });
    const mask = card.get("mask");
    const outline = mask.element.closest("svg");
    expect(outline?.getAttribute("aria-hidden")).toBe("true");
    expect(outline?.getAttribute("focusable")).toBe("false");
    expect(card.get("foreignObject").attributes("mask")).toBe(
      `url(#${mask.attributes("id")})`,
    );
    expect(card.find("foreignObject > div").exists()).toBe(true);

    await card.trigger("dragleave", {
      relatedTarget: card.get("header").element,
    });
    expect(card.find("mask").exists()).toBe(true);
    await card.trigger("dragleave", {
      relatedTarget: null,
    });
    expect(card.find("mask").exists()).toBe(false);

    await wrapper.setProps({
      itemSelectionActive: true,
    });
    await card.trigger("dragover", {
      dataTransfer: {
        types: [
          "Files",
        ],
      },
    });
    expect(card.find("mask").exists()).toBe(false);
    expect(mocks.enqueue).not.toHaveBeenCalled();
    wrapper.unmount();
  });
  it("themes the outlined drag handle icon and preserves the drag-mode toggle", async () => {
    const theme = themePalette("blue");
    const ui = useNotesUiStore();
    ui.isNoteDragging = true;
    const { wrapper } = await mountNote(undefined, NOTE, {}, theme.provide);
    const handle = wrapper
      .findAllComponents(UiButton)
      .find(
        (button) => button.attributes("data-action-log") === "note.reorder",
      );
    expect(handle?.props()).toMatchObject({
      useThematicPalette: true,
      noBackground: true,
      noBorder: false,
    });
    expect(handle?.attributes("draggable")).toBe("true");
    expect(handle?.attributes("aria-label")).toBeTruthy();
    expect(handle?.attributes("aria-describedby")).toBeTruthy();
    expect(handle?.getComponent(UiIcon).props()).toMatchObject({
      icon: "drag_indicator",
      palette: "blue",
      rotateTurn: 0.25,
    });
    theme.palette.value = "forest";
    await wrapper.vm.$nextTick();
    expect(handle?.getComponent(UiIcon).props("palette")).toBe("forest");
    ui.isNoteDragging = false;
    await wrapper.vm.$nextTick();
    expect(wrapper.find('[data-action-log="note.reorder"]').exists()).toBe(
      false,
    );
    wrapper.unmount();
  });

  it("themes note controls and menu settings while keeping deletion fixed red", async () => {
    const theme = themePalette("blue");
    const { wrapper } = await mountNote(undefined, NOTE, {}, theme.provide);
    for (const action of [
      "note.expand.toggle",
      "note.menu.toggle",
      "noteItem.create.open",
    ]) {
      const button = wrapper
        .findAllComponents(UiButton)
        .find(
          (candidate) => candidate.attributes("data-action-log") === action,
        );
      expect(button?.props("useThematicPalette")).toBe(true);
      expect(button?.getComponent(UiIcon).props("palette")).toBe("blue");
      expect(button?.props("noBackground")).toBe(false);
      expect(button?.props("noBorder")).not.toBe(true);
    }
    await wrapper.get('[data-action-log="note.menu.toggle"]').trigger("click");
    const remove = wrapper
      .findAllComponents(UiButton)
      .find(
        (button) =>
          button.attributes("data-action-log") === "note.delete.request",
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
    const checkbox = wrapper
      .findAllComponents(UiCheckbox)
      .find((item) =>
        item.find('[data-action-log="note.completable.toggle"]').exists(),
      );
    expect(checkbox?.props()).toMatchObject({
      useThematicPalette: true,
      noBackground: true,
    });
    theme.palette.value = "forest";
    await wrapper.vm.$nextTick();
    expect(remove?.getComponent(UiIcon).props("palette")).toBe("red");
    expect(wrapper.getComponent(UiDropdown).props("useThematicPalette")).toBe(
      true,
    );
    wrapper.unmount();
  });
  it("opens a blank note heading with one click and saves its new name on blur", async () => {
    const { wrapper, refresh } = await mountNote(undefined, {
      ...NOTE,
      name: null,
    });
    const heading = wrapper.get("h3");
    expect(heading.attributes("aria-label")).toBeTruthy();
    await heading.trigger("click");
    heading.element.textContent = "Named note";
    await heading.trigger("input");
    await heading.trigger("focusout");
    await flushPromises();
    expect(mocks.update).toHaveBeenCalledWith("space-id", "note-id", {
      name: "Named note",
    });
    expect(refresh).toHaveBeenCalledOnce();
    wrapper.unmount();
  });

  it.each([
    "retry",
    "cancelled",
    "unauthorized",
    "changed-note",
  ])("handles failed note name save: %s", async (reason) => {
    const { wrapper } = await mountNote();
    let fail: ((result: unknown) => void) | undefined;
    mocks.update.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          fail = resolve;
        }),
    );
    const field = wrapper.getComponent(UiEditableField);
    await field.vm.startEditing("Note draft");
    await field.get('[role="textbox"]').trigger("focusout");
    field.vm.$emit("save", "Duplicate");
    expect(mocks.update).toHaveBeenCalledOnce();
    if (reason === "changed-note") {
      await wrapper.setProps({
        note: {
          ...NOTE,
          id: "other-note",
        },
      });
    }
    fail?.({
      ok: false,
      error: {
        cancelled: reason === "cancelled",
        code: reason === "unauthorized" ? 401 : 500,
        message: null,
      },
    });
    await flushPromises();
    if (reason === "retry") {
      expect(field.get('[role="textbox"]').text()).toBe("Note draft");
      await field.get('[role="textbox"]').trigger("keydown", {
        key: "Enter",
      });
      await flushPromises();
      expect(mocks.update).toHaveBeenCalledTimes(2);
    } else {
      expect(wrapper.find("[contenteditable]").exists()).toBe(false);
    }
    wrapper.unmount();
  });
});
