/**
 * Notes space tests.
 *
 * @module-tag space/notes
 */
import { mockNuxtImport, mountSuspended } from "@nuxt/test-utils/runtime";
import { enableAutoUnmount, flushPromises } from "@vue/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { computed, type ShallowRef, shallowRef } from "vue";

import type { NoteBaseWithItems } from "~~/shared/types/spaces/values/notes/index.js";

import { NOTES_TUTORIAL_EVENTS } from "~/constants/spaces/tutorialEvents/notes.js";

import useSelectionStore from "~/stores/selection/index.js";
import useSpaceCreationStore from "~/stores/spaces/creation.js";
import useNotesUiStore from "~/stores/spaces/values/notes/ui.js";

import { SpaceTutorialEventChannelKey } from "~/components/spaces/tutorial/provideInject.js";

import ProgressBar from "~/components/shared/ProgressBar/ProgressBar.vue";
import SelectionActions from "~/components/shared/SelectionActions/SelectionActions.vue";
import NotesContent from "~/components/spaces/content/notes/index.vue";
import Note from "~/components/spaces/content/notes/Note.vue";
import NotePlaceholder from "~/components/spaces/content/notes/NotePlaceholder.vue";
import UiConfirmDialog from "~/components/ui/ConfirmDialog/UiConfirmDialog.vue";

const activeSpaces: ShallowRef<{
  id: string;
}>[] = [];
const tutorialEventEmitMock = vi.fn();
const isMobile = shallowRef(false);

enableAutoUnmount(afterEach);

const mocks = vi.hoisted(() => ({
  copyMany: vi.fn(),
  create: vi.fn(),
  duplicateMany: vi.fn(),
  moveMany: vi.fn(),
  fetchFull: vi.fn(),
  fullSpace: {
    value: {
      settings: {
        defaultExpanded: true,
        deleteNoteItemsWithoutConfirm: false,
        deleteNotesWithoutConfirm: false,
        progressBar: true,
      },
      values: [
        {
          afterId: null,
          canBeComplete: true,
          palette: null,
          createdAt: "2026-01-01T00:00:00.000Z",
          id: "first-note",
          name: "First",
          updatedAt: "2026-01-01T00:00:00.000Z",
          items: [
            {
              complete: true,
              createdAt: "2026-01-01T00:00:00.000Z",
              id: "item-1",
              noteId: "first-note",
              file: null,
              fileId: null,
              type: "text",
              updatedAt: "2026-01-01T00:00:00.000Z",
              value: "Done",
            },
            {
              complete: false,
              createdAt: "2026-01-01T00:00:00.000Z",
              id: "item-2",
              noteId: "first-note",
              file: null,
              fileId: null,
              type: "text",
              updatedAt: "2026-01-01T00:00:00.000Z",
              value: "Pending",
            },
          ],
          spaceId: "space-id",
        },
      ] as NoteBaseWithItems[],
    },
  },
  navigateTo: vi.fn(),
  removeAll: vi.fn(),
  removeMany: vi.fn(),
  setChecklistMany: vi.fn(),
  track: vi.fn(async (operation: () => unknown) => operation()),
  update: vi.fn(),
}));

mockNuxtImport("navigateTo", () => mocks.navigateTo);
mockNuxtImport("useLocalePath", () => () => (path: string) => `/en${path}`);

vi.mock("~/composables/useBreakpoints.ts", () => ({
  default: () => ({
    isMobile,
    isDesktop: computed(() => !isMobile.value),
    isTablet: shallowRef(false),
    active: computed(() => (isMobile.value ? "mobile" : "desktop")),
  }),
}));

vi.mock("~/stores/spaces/index.ts", () => ({
  default: () => ({
    fetchFull: mocks.fetchFull,
    spaces: [
      {
        id: "space-id",
        name: "Source space",
        type: "notes",
      },
      {
        id: "target-space-id",
        name: "Target space",
        type: "notes",
      },
    ],
  }),
}));
vi.mock("~/stores/spaces/values/notes/index.ts", () => ({
  default: () => ({
    copyMany: mocks.copyMany,
    create: mocks.create,
    duplicateMany: mocks.duplicateMany,
    moveMany: mocks.moveMany,
    removeAll: mocks.removeAll,
    removeMany: mocks.removeMany,
    setChecklistMany: mocks.setChecklistMany,
    update: mocks.update,
  }),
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
vi.mock("~/composables/useActiveSpace.js", () => ({
  default: () => {
    const activeSpace = shallowRef({
      id: "space-id",
    });
    activeSpaces.push(activeSpace);

    return activeSpace;
  },
}));
vi.mock("~/composables/useContainerLoading.ts", () => ({
  default: () => ({
    track: mocks.track,
  }),
}));
vi.mock("~/composables/useNotesFullSpace.js", () => ({
  default: () => mocks.fullSpace,
}));
vi.mock("~/composables/useNotesDragAndDrop.js", async () => {
  const { computed: createComputed, shallowRef: createShallowRef } =
    await import("vue");

  return {
    default: ({
      notes,
    }: {
      notes: {
        value: unknown[];
      };
    }) => ({
      displayNotes: createComputed(() => notes.value),
      draggedNoteId: createShallowRef(null),
      moveNote: vi.fn(),
      onDragend: vi.fn(),
      onDragstart: vi.fn(),
      onListDragover: vi.fn(),
      onListDrop: vi.fn(),
      onNoteDragover: vi.fn(),
    }),
  };
});

describe("NotesContent", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    isMobile.value = false;
    tutorialEventEmitMock.mockReset();
    activeSpaces.length = 0;
    mocks.fetchFull.mockResolvedValue({
      ok: true,
    });
    mocks.navigateTo.mockReset().mockResolvedValue(undefined);
    mocks.copyMany.mockResolvedValue({
      data: [],
      ok: true,
    });
    mocks.setChecklistMany.mockResolvedValue({
      data: undefined,
      ok: true,
    });
    mocks.fullSpace.value.settings.deleteNotesWithoutConfirm = false;
    mocks.fullSpace.value.values = [
      {
        afterId: null,
        canBeComplete: true,
        palette: null,
        createdAt: "2026-01-01T00:00:00.000Z",
        id: "first-note",
        name: "First",
        updatedAt: "2026-01-01T00:00:00.000Z",
        items: [
          {
            complete: true,
            createdAt: "2026-01-01T00:00:00.000Z",
            id: "item-1",
            noteId: "first-note",
            file: null,
            fileId: null,
            type: "text",
            updatedAt: "2026-01-01T00:00:00.000Z",
            value: "Done",
          },
          {
            complete: false,
            createdAt: "2026-01-01T00:00:00.000Z",
            id: "item-2",
            noteId: "first-note",
            file: null,
            fileId: null,
            type: "text",
            updatedAt: "2026-01-01T00:00:00.000Z",
            value: "Pending",
          },
        ],
        spaceId: "space-id",
      },
    ];
    mocks.removeMany.mockResolvedValue({
      data: undefined,
      ok: true,
    });
    mocks.removeAll.mockResolvedValue({
      data: undefined,
      ok: true,
    });
    mocks.duplicateMany.mockResolvedValue({
      data: [],
      ok: true,
    });
    mocks.moveMany.mockResolvedValue({
      data: [],
      ok: true,
    });
    mocks.update.mockResolvedValue({
      ok: true,
    });
    mocks.create.mockResolvedValue({
      data: {
        success: [
          {
            id: "created-note",
          },
        ],
      },
      ok: true,
    });
    useSelectionStore().reset();
    useSpaceCreationStore().reset();
    useNotesUiStore().reset();
  });

  afterEach(() => {
    document.body.innerHTML = "";
  });

  it("loads the full space in the background on mount", async () => {
    await mountSuspended(NotesContent);
    await flushPromises();

    expect(mocks.track).toHaveBeenCalledWith(expect.any(Function), {
      blocking: false,
    });
    expect(mocks.fetchFull).toHaveBeenCalledWith("space-id", {
      onError: {
        messageKey: "errors.load_failed",
        type: "error",
      },
    });
  });

  it("loads full data when another space becomes active", async () => {
    await mountSuspended(NotesContent);
    await flushPromises();
    mocks.fetchFull.mockClear();

    const activeSpace = activeSpaces[0];
    if (!activeSpace) {
      throw new Error("Notes content active space ref was not created");
    }
    activeSpace.value = {
      id: "duplicate-id",
    };
    await flushPromises();

    expect(mocks.fetchFull).toHaveBeenCalledOnce();
    expect(mocks.fetchFull).toHaveBeenCalledWith("duplicate-id", {
      onError: {
        messageKey: "errors.load_failed",
        type: "error",
      },
    });
  });

  it("renders notes and progress over completable items", async () => {
    const wrapper = await mountSuspended(NotesContent);
    const progress = wrapper.findComponent(ProgressBar);

    expect(wrapper.findAllComponents(Note)).toHaveLength(1);
    expect(progress.props("completed")).toBe(1);
    expect(progress.props("confetti")).toBe(true);
    expect(progress.props("total")).toBe(2);
  });

  it("opens the focused creation form from the loaded empty state", async () => {
    mocks.fullSpace.value.values = [];
    const wrapper = await mountSuspended(NotesContent, {
      attachTo: document.body,
    });
    const emptyStateAction = wrapper.get(
      '[data-action-log="note.create.open"]',
    );

    expect(emptyStateAction.text()).toContain("Nothing here yet");
    expect(emptyStateAction.text()).toContain("Create your first note");
    expect(wrapper.findComponent(NotePlaceholder).exists()).toBe(false);

    await emptyStateAction.trigger("click");
    await flushPromises();

    const placeholder = wrapper.getComponent(NotePlaceholder);
    expect(useNotesUiStore().isNoteAdding).toBe(true);
    expect(wrapper.find('[data-action-log="note.create.open"]').exists()).toBe(
      false,
    );
    expect(document.activeElement).toBe(placeholder.get("input").element);
    wrapper.unmount();
  });

  it("connects active note selection to the shared selection store", async () => {
    const selectionStore = useSelectionStore();
    const wrapper = await mountSuspended(NotesContent);

    expect(
      wrapper.find('[data-action-log="note.selection.toggle"]').exists(),
    ).toBe(false);

    selectionStore.activate();
    await wrapper.vm.$nextTick();

    const selection = wrapper.get('[data-action-log="note.selection.toggle"]');
    await selection.trigger("click");

    expect(selectionStore.selectedIds).toEqual([
      "first-note",
    ]);

    await selection.trigger("click");

    expect(selectionStore.selectedIds).toEqual([]);
  });

  it("owns item selection for one note and excludes note selection", async () => {
    const selectionStore = useSelectionStore();
    selectionStore.activate();
    selectionStore.select("first-note");
    const wrapper = await mountSuspended(NotesContent);
    const note = wrapper.getComponent(Note);

    note.vm.$emit("itemSelectionStart", "first-note", true);
    await wrapper.vm.$nextTick();

    expect(selectionStore.isActive).toBe(false);
    expect(note.props("itemSelectionActive")).toBe(true);
    expect(note.props("selectedItemIds")).toEqual([
      "item-1",
      "item-2",
    ]);

    note.vm.$emit("itemSelectionToggle", "item-1", false);
    await wrapper.vm.$nextTick();
    expect(note.props("selectedItemIds")).toEqual([
      "item-2",
    ]);

    selectionStore.activate();
    await wrapper.vm.$nextTick();
    expect(note.props("itemSelectionActive")).toBe(false);
    expect(note.props("selectedItemIds")).toEqual([]);
  });

  it("reconciles stale selected ids on mount", async () => {
    const selectionStore = useSelectionStore();
    selectionStore.activate();
    selectionStore.select("removed-note");

    await mountSuspended(NotesContent);

    expect(selectionStore.selectedIds).toEqual([]);
  });

  it("disables selected duplication for an empty selection", async () => {
    useSelectionStore().activate();
    await mountSuspended(NotesContent);

    document.body
      .querySelector<HTMLButtonElement>(
        '[data-context-bar] [aria-haspopup="true"]',
      )
      ?.click();
    await flushPromises();

    expect(
      document.body.querySelector<HTMLButtonElement>(
        '[data-action-log="note.selection.duplicate"]',
      )?.disabled,
    ).toBe(true);
  });

  it("disables checklist enable when every selected note is a checklist", async () => {
    const selectionStore = useSelectionStore();
    selectionStore.activate();
    selectionStore.select("first-note");
    await mountSuspended(NotesContent);

    document.body
      .querySelector<HTMLButtonElement>(
        '[data-context-bar] [aria-haspopup="true"]',
      )
      ?.click();
    await flushPromises();

    const enable = document.body.querySelector<HTMLButtonElement>(
      '[data-action-log="note.selection.checklist.enable"]',
    );
    const disable = document.body.querySelector<HTMLButtonElement>(
      '[data-action-log="note.selection.checklist.disable"]',
    );
    expect(enable?.textContent).toContain("Enable checklist");
    expect(enable?.disabled).toBe(true);
    expect(disable?.textContent).toContain("Disable checklist");
    expect(disable?.disabled).toBe(false);
  });

  it("disables checklist disable when every selected note is a plain list", async () => {
    mocks.fullSpace.value.values = [
      {
        ...mocks.fullSpace.value.values[0],
        canBeComplete: false,
      } as NoteBaseWithItems,
    ];
    const selectionStore = useSelectionStore();
    selectionStore.activate();
    selectionStore.select("first-note");
    await mountSuspended(NotesContent);

    document.body
      .querySelector<HTMLButtonElement>(
        '[data-context-bar] [aria-haspopup="true"]',
      )
      ?.click();
    await flushPromises();

    const enable = document.body.querySelector<HTMLButtonElement>(
      '[data-action-log="note.selection.checklist.enable"]',
    );
    const disable = document.body.querySelector<HTMLButtonElement>(
      '[data-action-log="note.selection.checklist.disable"]',
    );
    expect(enable?.disabled).toBe(false);
    expect(disable?.disabled).toBe(true);
  });

  it.each([
    {
      action: "enable",
      enabled: true,
    },
    {
      action: "disable",
      enabled: false,
    },
  ])(
    "applies checklist $action immediately for a mixed selection and ends selection after refresh",
    async ({ action, enabled }) => {
      mocks.fullSpace.value.values.push({
        afterId: "first-note",
        canBeComplete: false,
        palette: null,
        createdAt: "2026-01-01T00:00:00.000Z",
        id: "second-note",
        name: "Second",
        updatedAt: "2026-01-01T00:00:00.000Z",
        items: [],
        spaceId: "space-id",
      });
      const selectionStore = useSelectionStore();
      selectionStore.activate();
      selectionStore.select("first-note");
      selectionStore.select("second-note");
      await mountSuspended(NotesContent);

      document.body
        .querySelector<HTMLButtonElement>(
          '[data-context-bar] [aria-haspopup="true"]',
        )
        ?.click();
      await flushPromises();
      const enable = document.body.querySelector<HTMLButtonElement>(
        '[data-action-log="note.selection.checklist.enable"]',
      );
      const disable = document.body.querySelector<HTMLButtonElement>(
        '[data-action-log="note.selection.checklist.disable"]',
      );
      expect(enable?.disabled).toBe(false);
      expect(disable?.disabled).toBe(false);

      let resolveRefresh: (() => void) | undefined;
      mocks.fetchFull.mockImplementationOnce(
        () =>
          new Promise<{
            ok: true;
          }>((resolve) => {
            resolveRefresh = () =>
              resolve({
                ok: true,
              });
          }),
      );
      const button = action === "enable" ? enable : disable;
      button?.click();
      await flushPromises();

      expect(mocks.setChecklistMany).toHaveBeenCalledWith("space-id", [
        {
          enabled,
          id: "first-note",
        },
        {
          enabled,
          id: "second-note",
        },
      ]);
      expect(document.body.querySelector('[role="alertdialog"]')).toBeNull();
      expect(mocks.fetchFull).toHaveBeenCalledTimes(2);
      expect(selectionStore.isActive).toBe(true);
      expect(selectionStore.selectedIds).toEqual([
        "first-note",
        "second-note",
      ]);
      button?.click();
      await flushPromises();
      expect(mocks.setChecklistMany).toHaveBeenCalledOnce();

      resolveRefresh?.();
      await flushPromises();

      expect(selectionStore.isActive).toBe(false);
      expect(selectionStore.selectedIds).toEqual([]);
    },
  );

  it("disables checklist immediately and keeps the selection available for retry after failure", async () => {
    mocks.setChecklistMany.mockResolvedValueOnce({
      error: {
        code: 500,
        message: "failure",
      },
      ok: false,
    });
    const selectionStore = useSelectionStore();
    selectionStore.activate();
    selectionStore.select("first-note");
    await mountSuspended(NotesContent);

    document.body
      .querySelector<HTMLButtonElement>(
        '[data-context-bar] [aria-haspopup="true"]',
      )
      ?.click();
    await flushPromises();
    const disable = document.body.querySelector<HTMLButtonElement>(
      '[data-action-log="note.selection.checklist.disable"]',
    );
    disable?.click();
    await flushPromises();

    expect(mocks.setChecklistMany).toHaveBeenCalledWith("space-id", [
      {
        enabled: false,
        id: "first-note",
      },
    ]);
    expect(mocks.setChecklistMany).toHaveBeenCalledOnce();
    expect(document.body.querySelector('[role="alertdialog"]')).toBeNull();
    expect(mocks.fetchFull).toHaveBeenCalledOnce();
    expect(selectionStore.isActive).toBe(true);
    expect(selectionStore.selectedIds).toEqual([
      "first-note",
    ]);
    expect(disable?.disabled).toBe(false);

    disable?.click();
    await flushPromises();

    expect(mocks.setChecklistMany).toHaveBeenCalledTimes(2);
    expect(mocks.fetchFull).toHaveBeenCalledTimes(2);
    expect(selectionStore.isActive).toBe(false);
  });

  it("copies the captured selection to an existing space and ends selection", async () => {
    const selectionStore = useSelectionStore();
    selectionStore.activate();
    selectionStore.select("first-note");
    await mountSuspended(NotesContent);

    document.body
      .querySelector<HTMLButtonElement>(
        '[data-context-bar] [aria-haspopup="true"]',
      )
      ?.click();
    await flushPromises();
    document.body
      .querySelector<HTMLButtonElement>(
        '[data-action-log="note.selection.copy.open"]',
      )
      ?.click();
    await flushPromises();
    document.body
      .querySelector<HTMLButtonElement>(
        '[data-action-log="note.selection.copy.toSpace"]',
      )
      ?.click();
    await flushPromises();

    expect(mocks.copyMany).toHaveBeenCalledWith(
      "space-id",
      [
        "first-note",
      ],
      "target-space-id",
    );
    expect(mocks.fetchFull).toHaveBeenCalledOnce();
    expect(selectionStore.isActive).toBe(false);
    expect(selectionStore.selectedIds).toEqual([]);
  });

  it("keeps the captured selection and destination view when copying fails", async () => {
    mocks.copyMany.mockResolvedValue({
      error: {
        code: 500,
        message: "failure",
      },
      ok: false,
    });
    const selectionStore = useSelectionStore();
    selectionStore.activate();
    selectionStore.select("first-note");
    await mountSuspended(NotesContent);

    document.body
      .querySelector<HTMLButtonElement>(
        '[data-context-bar] [aria-haspopup="true"]',
      )
      ?.click();
    await flushPromises();
    document.body
      .querySelector<HTMLButtonElement>(
        '[data-action-log="note.selection.copy.open"]',
      )
      ?.click();
    await flushPromises();
    document.body
      .querySelector<HTMLButtonElement>(
        '[data-action-log="note.selection.copy.toSpace"]',
      )
      ?.click();
    await flushPromises();

    expect(selectionStore.isActive).toBe(true);
    expect(selectionStore.selectedIds).toEqual([
      "first-note",
    ]);
    expect(
      document.body.querySelector(
        '[data-action-log="note.selection.copy.toSpace"]',
      ),
    ).not.toBeNull();
  });

  it("stores an independent preset before navigating to space creation", async () => {
    const selectionStore = useSelectionStore();
    selectionStore.activate();
    selectionStore.select("first-note");
    await mountSuspended(NotesContent);

    document.body
      .querySelector<HTMLButtonElement>(
        '[data-context-bar] [aria-haspopup="true"]',
      )
      ?.click();
    await flushPromises();
    document.body
      .querySelector<HTMLButtonElement>(
        '[data-action-log="note.selection.copy.open"]',
      )
      ?.click();
    await flushPromises();
    document.body
      .querySelector<HTMLButtonElement>(
        '[data-action-log="note.selection.copy.createSpace"]',
      )
      ?.click();
    await flushPromises();

    expect(useSpaceCreationStore().preset).toMatchObject({
      type: "notes",
      values: [
        {
          id: null,
          name: "First",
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

  it("restores the copy flow when creation navigation is cancelled", async () => {
    mocks.navigateTo.mockResolvedValue(false);
    const selectionStore = useSelectionStore();
    selectionStore.activate();
    selectionStore.select("first-note");
    await mountSuspended(NotesContent);

    document.body
      .querySelector<HTMLButtonElement>(
        '[data-context-bar] [aria-haspopup="true"]',
      )
      ?.click();
    await flushPromises();
    document.body
      .querySelector<HTMLButtonElement>(
        '[data-action-log="note.selection.copy.open"]',
      )
      ?.click();
    await flushPromises();
    document.body
      .querySelector<HTMLButtonElement>(
        '[data-action-log="note.selection.copy.createSpace"]',
      )
      ?.click();
    await flushPromises();

    expect(useSpaceCreationStore().preset).toBeNull();
    expect(selectionStore.isActive).toBe(true);
    expect(
      document.body.querySelector<HTMLButtonElement>(
        '[data-action-log="note.selection.copy.createSpace"]',
      )?.disabled,
    ).toBe(false);
  });

  it("duplicates captured selection, refreshes and ends selection on success", async () => {
    const selectionStore = useSelectionStore();
    selectionStore.activate();
    selectionStore.select("first-note");
    await mountSuspended(NotesContent);

    document.body
      .querySelector<HTMLButtonElement>(
        '[data-context-bar] [aria-haspopup="true"]',
      )
      ?.click();
    await flushPromises();
    document.body
      .querySelector<HTMLButtonElement>(
        '[data-action-log="note.selection.duplicate"]',
      )
      ?.click();
    await flushPromises();

    expect(mocks.duplicateMany).toHaveBeenCalledWith("space-id", [
      "first-note",
    ]);
    expect(mocks.fetchFull).toHaveBeenCalledTimes(2);
    expect(selectionStore.isActive).toBe(false);
    expect(selectionStore.selectedIds).toEqual([]);
  });

  it("keeps selection when selected duplication fails", async () => {
    mocks.duplicateMany.mockResolvedValue({
      error: {
        code: 500,
        message: "failure",
      },
      ok: false,
    });
    const selectionStore = useSelectionStore();
    selectionStore.activate();
    selectionStore.select("first-note");
    await mountSuspended(NotesContent);

    document.body
      .querySelector<HTMLButtonElement>(
        '[data-context-bar] [aria-haspopup="true"]',
      )
      ?.click();
    await flushPromises();
    document.body
      .querySelector<HTMLButtonElement>(
        '[data-action-log="note.selection.duplicate"]',
      )
      ?.click();
    await flushPromises();

    expect(selectionStore.isActive).toBe(true);
    expect(selectionStore.selectedIds).toEqual([
      "first-note",
    ]);
    expect(mocks.fetchFull).toHaveBeenCalledOnce();
  });

  it("blocks repeated duplication and does not reset a changed space selection", async () => {
    let resolveDuplicate:
      | ((value: { data: never[]; ok: true }) => void)
      | undefined;
    mocks.duplicateMany.mockReturnValue(
      new Promise((resolve) => {
        resolveDuplicate = resolve;
      }),
    );
    const selectionStore = useSelectionStore();
    selectionStore.activate();
    selectionStore.select("first-note");
    await mountSuspended(NotesContent);

    document.body
      .querySelector<HTMLButtonElement>(
        '[data-context-bar] [aria-haspopup="true"]',
      )
      ?.click();
    await flushPromises();
    const duplicateButton = document.body.querySelector<HTMLButtonElement>(
      '[data-action-log="note.selection.duplicate"]',
    );
    duplicateButton?.click();
    duplicateButton?.click();
    await flushPromises();

    expect(mocks.duplicateMany).toHaveBeenCalledOnce();
    const activeSpace = activeSpaces[0];
    if (!activeSpace) {
      throw new Error("Notes content active space ref was not created");
    }
    activeSpace.value = {
      id: "another-space-id",
    };
    selectionStore.selectAll([
      "another-note",
    ]);
    resolveDuplicate?.({
      data: [],
      ok: true,
    });
    await flushPromises();

    expect(selectionStore.isActive).toBe(true);
    expect(selectionStore.selectedIds).toEqual([
      "another-note",
    ]);
  });

  it("confirms selected deletion, refreshes and ends selection on success", async () => {
    const selectionStore = useSelectionStore();
    selectionStore.activate();
    selectionStore.select("first-note");
    const wrapper = await mountSuspended(NotesContent);
    const deleteAction = wrapper
      .getComponent(SelectionActions)
      .props("deleteAction");
    if (typeof deleteAction !== "function") {
      throw new Error("Note selection must expose its Delete action");
    }
    deleteAction();
    await flushPromises();

    expect(document.body.textContent).toContain("Delete selected notes (1)?");
    document.body
      .querySelector<HTMLButtonElement>(
        '[data-action-log="note.selection.delete.confirm"]',
      )
      ?.click();
    await flushPromises();

    expect(mocks.removeMany).toHaveBeenCalledWith("space-id", [
      "first-note",
    ]);
    expect(mocks.fetchFull).toHaveBeenCalledTimes(2);
    expect(selectionStore.isActive).toBe(false);
    expect(selectionStore.selectedIds).toEqual([]);
  });

  it("keeps selection and confirmation open when deletion fails", async () => {
    mocks.removeMany.mockResolvedValue({
      error: {
        code: 500,
        message: "failure",
      },
      ok: false,
    });
    const selectionStore = useSelectionStore();
    selectionStore.activate();
    selectionStore.select("first-note");
    await mountSuspended(NotesContent);

    document.body
      .querySelector<HTMLButtonElement>(
        '[data-context-bar] [aria-haspopup="true"]',
      )
      ?.click();
    await flushPromises();
    document.body
      .querySelector<HTMLButtonElement>(
        '[data-action-log="note.selection.delete.request"]',
      )
      ?.click();
    await flushPromises();
    document.body
      .querySelector<HTMLButtonElement>(
        '[data-action-log="note.selection.delete.confirm"]',
      )
      ?.click();
    await flushPromises();

    expect(selectionStore.isActive).toBe(true);
    expect(selectionStore.selectedIds).toEqual([
      "first-note",
    ]);
    expect(document.body.textContent).toContain("Delete selected notes (1)?");
  });

  it("deletes immediately when confirmation is disabled", async () => {
    mocks.fullSpace.value.settings.deleteNotesWithoutConfirm = true;
    const selectionStore = useSelectionStore();
    selectionStore.activate();
    selectionStore.select("first-note");
    await mountSuspended(NotesContent);

    document.body
      .querySelector<HTMLButtonElement>(
        '[data-context-bar] [aria-haspopup="true"]',
      )
      ?.click();
    await flushPromises();
    document.body
      .querySelector<HTMLButtonElement>(
        '[data-action-log="note.selection.delete.request"]',
      )
      ?.click();
    await flushPromises();

    expect(mocks.removeMany).toHaveBeenCalledWith("space-id", [
      "first-note",
    ]);
    expect(document.body.textContent).not.toContain(
      "Delete selected notes (1)?",
    );
  });

  it("always confirms delete-all when ordinary note confirmation is disabled", async () => {
    mocks.fullSpace.value.settings.deleteNotesWithoutConfirm = true;
    const wrapper = await mountSuspended(NotesContent);

    useNotesUiStore().isDeleteAllDialogOpen = true;
    await wrapper.vm.$nextTick();
    const dialog = wrapper
      .findAllComponents(UiConfirmDialog)
      .find(
        (candidate) =>
          candidate.props("confirmActionLog") === "note.deleteAll.confirm",
      );

    expect(dialog?.props("modelValue")).toBe(true);
    expect(dialog?.props("title")).toBe("Delete all notes");
    expect(dialog?.props("description")).toBe(
      "Delete all notes? This action cannot be undone",
    );
    expect(mocks.removeAll).not.toHaveBeenCalled();
  });

  it("deletes all notes, refreshes and ends note selection on success", async () => {
    const selectionStore = useSelectionStore();
    selectionStore.activate();
    selectionStore.select("first-note");
    const wrapper = await mountSuspended(NotesContent);
    useNotesUiStore().isDeleteAllDialogOpen = true;
    await wrapper.vm.$nextTick();
    const dialog = wrapper
      .findAllComponents(UiConfirmDialog)
      .find(
        (candidate) =>
          candidate.props("confirmActionLog") === "note.deleteAll.confirm",
      );
    if (!dialog) {
      throw new Error("Delete-all confirmation not found");
    }

    dialog.vm.$emit("confirm");
    await flushPromises();

    expect(mocks.removeAll).toHaveBeenCalledWith("space-id");
    expect(mocks.fetchFull).toHaveBeenCalledTimes(2);
    expect(useNotesUiStore().isDeleteAllDialogOpen).toBe(false);
    expect(selectionStore.isActive).toBe(false);
    expect(selectionStore.selectedIds).toEqual([]);
  });

  it("keeps delete-all confirmation and selection available after failure", async () => {
    mocks.removeAll.mockResolvedValue({
      error: {
        code: 500,
        message: "failure",
      },
      ok: false,
    });
    const selectionStore = useSelectionStore();
    selectionStore.activate();
    selectionStore.select("first-note");
    const wrapper = await mountSuspended(NotesContent);
    useNotesUiStore().isDeleteAllDialogOpen = true;
    await wrapper.vm.$nextTick();
    const dialog = wrapper
      .findAllComponents(UiConfirmDialog)
      .find(
        (candidate) =>
          candidate.props("confirmActionLog") === "note.deleteAll.confirm",
      );
    if (!dialog) {
      throw new Error("Delete-all confirmation not found");
    }

    dialog.vm.$emit("confirm");
    await flushPromises();

    expect(mocks.removeAll).toHaveBeenCalledOnce();
    expect(mocks.fetchFull).toHaveBeenCalledOnce();
    expect(useNotesUiStore().isDeleteAllDialogOpen).toBe(true);
    expect(selectionStore.isActive).toBe(true);
    expect(selectionStore.selectedIds).toEqual([
      "first-note",
    ]);
  });

  it("blocks repeated delete-all confirmations while the request is pending", async () => {
    let resolveRemoveAll:
      | ((value: { data: undefined; ok: true }) => void)
      | undefined;
    mocks.removeAll.mockReturnValue(
      new Promise((resolve) => {
        resolveRemoveAll = resolve;
      }),
    );
    const wrapper = await mountSuspended(NotesContent);
    useNotesUiStore().isDeleteAllDialogOpen = true;
    await wrapper.vm.$nextTick();
    const dialog = wrapper
      .findAllComponents(UiConfirmDialog)
      .find(
        (candidate) =>
          candidate.props("confirmActionLog") === "note.deleteAll.confirm",
      );
    if (!dialog) {
      throw new Error("Delete-all confirmation not found");
    }

    dialog.vm.$emit("confirm");
    dialog.vm.$emit("confirm");

    expect(mocks.removeAll).toHaveBeenCalledOnce();
    resolveRemoveAll?.({
      data: undefined,
      ok: true,
    });
    await flushPromises();
  });

  it("creates an untitled note at the list head and relinks the former first note", async () => {
    useNotesUiStore().isNoteAdding = true;
    const wrapper = await mountSuspended(NotesContent, {
      global: {
        provide: {
          [SpaceTutorialEventChannelKey as symbol]: {
            emit: tutorialEventEmitMock,
            subscribe: vi.fn(),
          },
        },
      },
    });

    wrapper.findComponent(NotePlaceholder).vm.$emit("create", null);
    await flushPromises();

    expect(mocks.create).toHaveBeenCalledWith("space-id", [
      expect.objectContaining({
        afterId: null,
        canBeComplete: true,
        name: null,
        spaceId: "space-id",
      }),
    ]);
    expect(mocks.update).toHaveBeenCalledWith(
      "space-id",
      "first-note",
      {
        afterId: "created-note",
      },
      {
        onError: "silent",
      },
    );
    expect(useNotesUiStore().isNoteAdding).toBe(false);
    expect(tutorialEventEmitMock).toHaveBeenCalledWith(
      NOTES_TUTORIAL_EVENTS.NOTE_CREATED,
    );
  });

  it("appends from the mobile footer without relinking the head and restores footer focus", async () => {
    isMobile.value = true;
    const first = mocks.fullSpace.value.values[0];
    if (!first) {
      throw new Error("Missing first note");
    }
    mocks.fullSpace.value.values.push({
      ...first,
      id: "tail-note",
      afterId: first.id,
      name: "Tail",
    });
    const wrapper = await mountSuspended(NotesContent, {
      attachTo: document.body,
    });
    await flushPromises();
    mocks.update.mockClear();
    const button = wrapper.get('[data-action-log="note.create.openAtEnd"]');
    expect(button.text()).toBe("Add note");
    await button.trigger("click");
    const placeholder = wrapper.getComponent(NotePlaceholder);
    expect(placeholder.element.tagName).toBe("DIV");
    expect(placeholder.element.closest("ul")).toBeNull();
    await placeholder.get("input").setValue("Last note");
    await placeholder.get("form").trigger("submit");
    await flushPromises();
    expect(mocks.create).toHaveBeenCalledWith("space-id", [
      expect.objectContaining({
        afterId: "tail-note",
        name: "Last note",
      }),
    ]);
    expect(mocks.update).not.toHaveBeenCalled();
    expect(useNotesUiStore().isNoteCreating).toBe(false);
    expect(document.activeElement).toBe(
      wrapper.get('[data-action-log="note.create.openAtEnd"]').element,
    );
  });

  it("keeps the bottom draft after a failed request and blocks duplicate submissions", async () => {
    isMobile.value = true;
    let finish: ((value: { ok: false }) => void) | undefined;
    mocks.create.mockReturnValueOnce(
      new Promise((resolve) => {
        finish = resolve;
      }),
    );
    const wrapper = await mountSuspended(NotesContent);
    await wrapper
      .get('[data-action-log="note.create.openAtEnd"]')
      .trigger("click");
    const placeholder = wrapper.getComponent(NotePlaceholder);
    await placeholder.get("input").setValue("Retain draft");
    await placeholder.get("form").trigger("submit");
    placeholder.vm.$emit("create", "Repeated");
    expect(mocks.create).toHaveBeenCalledOnce();
    expect(useNotesUiStore().isNoteCreating).toBe(true);
    finish?.({
      ok: false,
    });
    await flushPromises();
    expect(useNotesUiStore().isNoteCreating).toBe(false);
    expect(
      wrapper.getComponent(NotePlaceholder).get("input").element.value,
    ).toBe("Retain draft");
    expect(useNotesUiStore().noteAddingPosition).toBe("end");
  });

  it("keeps an open footer form across resize but does not duplicate the empty state", async () => {
    isMobile.value = true;
    const wrapper = await mountSuspended(NotesContent);
    await wrapper
      .get('[data-action-log="note.create.openAtEnd"]')
      .trigger("click");
    isMobile.value = false;
    await wrapper.vm.$nextTick();
    expect(wrapper.getComponent(NotePlaceholder).props("position")).toBe("end");
    wrapper.unmount();
    isMobile.value = true;
    mocks.fullSpace.value.values = [];
    const empty = await mountSuspended(NotesContent);
    expect(
      empty.find('[data-action-log="note.create.openAtEnd"]').exists(),
    ).toBe(false);
    expect(empty.find('[data-action-log="note.create.open"]').exists()).toBe(
      true,
    );
  });

  it("ignores a late create result after the active space changes", async () => {
    useNotesUiStore().isNoteAdding = true;
    let finish:
      | ((value: {
          ok: true;
          data: {
            success: {
              id: string;
            }[];
          };
        }) => void)
      | undefined;
    mocks.create.mockReturnValueOnce(
      new Promise((resolve) => {
        finish = resolve;
      }),
    );
    const wrapper = await mountSuspended(NotesContent);
    await flushPromises();
    wrapper.getComponent(NotePlaceholder).vm.$emit("create", "Old draft");
    const activeSpace = activeSpaces[0];
    if (!activeSpace) {
      throw new Error("Missing active space");
    }
    activeSpace.value = {
      id: "next-space",
    };
    await flushPromises();
    mocks.update.mockClear();
    mocks.fetchFull.mockClear();
    useNotesUiStore().isNoteAdding = true;
    useNotesUiStore().isNoteCreating = true;
    finish?.({
      ok: true,
      data: {
        success: [
          {
            id: "late-note",
          },
        ],
      },
    });
    await flushPromises();
    expect(mocks.update).not.toHaveBeenCalled();
    expect(mocks.fetchFull).not.toHaveBeenCalled();
    expect(useNotesUiStore().isNoteAdding).toBe(true);
    expect(useNotesUiStore().isNoteCreating).toBe(true);
  });

  it("replaces note selection with drag mode and closes it through the bar", async () => {
    const wrapper = await mountSuspended(NotesContent);
    const selection = useSelectionStore();
    selection.activate();
    selection.select("first-note");
    useNotesUiStore().isNoteDragging = true;
    await wrapper.vm.$nextTick();
    expect(selection.isActive).toBe(false);
    expect(selection.selectedIds).toEqual([]);
    expect(document.querySelectorAll("[data-context-bar]")).toHaveLength(1);
    document
      .querySelector<HTMLButtonElement>(
        '[data-action-log="note.dragMode.close"]',
      )
      ?.click();
    await wrapper.vm.$nextTick();
    expect(useNotesUiStore().isNoteDragging).toBe(false);
    expect(document.querySelector("[data-context-bar]")).toBeNull();
  });

  it("does not advance the tutorial when the authoritative refresh fails", async () => {
    useNotesUiStore().isNoteAdding = true;
    const wrapper = await mountSuspended(NotesContent, {
      global: {
        provide: {
          [SpaceTutorialEventChannelKey as symbol]: {
            emit: tutorialEventEmitMock,
            subscribe: vi.fn(),
          },
        },
      },
    });
    await flushPromises();
    mocks.fetchFull.mockResolvedValue({
      error: {
        code: 500,
        message: "Refresh failed",
      },
      ok: false,
    });

    wrapper.findComponent(NotePlaceholder).vm.$emit("create", null);
    await flushPromises();

    expect(mocks.create).toHaveBeenCalledOnce();
    expect(tutorialEventEmitMock).not.toHaveBeenCalled();
  });

  it("resets Notes UI state when the content unmounts", async () => {
    const wrapper = await mountSuspended(NotesContent);
    const uiStore = useNotesUiStore();
    uiStore.isNoteAdding = true;
    uiStore.isNoteDragging = true;
    uiStore.setAllExpanded(false);

    wrapper.unmount();

    expect(uiStore.expansionRequest).toBeNull();
    expect(uiStore.isNoteAdding).toBe(false);
    expect(uiStore.isNoteDragging).toBe(false);
  });

  it("moves the captured selection to an existing space", async () => {
    const selectionStore = useSelectionStore();
    selectionStore.activate();
    selectionStore.select("first-note");
    await mountSuspended(NotesContent);

    document.body
      .querySelector<HTMLButtonElement>(
        '[data-context-bar] [aria-haspopup="true"]',
      )
      ?.click();
    await flushPromises();
    document.body
      .querySelector<HTMLButtonElement>(
        '[data-action-log="note.selection.move.open"]',
      )
      ?.click();
    await flushPromises();
    document.body
      .querySelector<HTMLButtonElement>(
        '[data-action-log="note.selection.move.toSpace"]',
      )
      ?.click();
    await flushPromises();

    expect(mocks.moveMany).toHaveBeenCalledWith(
      "space-id",
      [
        "first-note",
      ],
      "target-space-id",
    );
    expect(mocks.fetchFull).toHaveBeenCalledTimes(2);
    expect(selectionStore.isActive).toBe(false);
  });

  it("stores selected move intent before space creation", async () => {
    const selectionStore = useSelectionStore();
    selectionStore.activate();
    selectionStore.select("first-note");
    await mountSuspended(NotesContent);

    document.body
      .querySelector<HTMLButtonElement>(
        '[data-context-bar] [aria-haspopup="true"]',
      )
      ?.click();
    await flushPromises();
    document.body
      .querySelector<HTMLButtonElement>(
        '[data-action-log="note.selection.move.open"]',
      )
      ?.click();
    await flushPromises();
    document.body
      .querySelector<HTMLButtonElement>(
        '[data-action-log="note.selection.move.createSpace"]',
      )
      ?.click();
    await flushPromises();

    expect(useSpaceCreationStore().postAction).toEqual({
      data: {
        action: "moveNotes",
        noteIds: [
          "first-note",
        ],
        sourceSpaceId: "space-id",
      },
      type: "notes",
    });
  });
});
