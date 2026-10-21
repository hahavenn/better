import { mockNuxtImport, mountSuspended } from "@nuxt/test-utils/runtime";
import { flushPromises } from "@vue/test-utils";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { NoteBaseWithValues } from "~~/shared/types/workspaces/values/notes/index.js";

import useSelectionStore from "~/stores/selection/index.js";
import useNotesUiStore from "~/stores/workspaces/values/notes/ui.js";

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
  copy: vi.fn(),
  createValue: vi.fn(),
  duplicate: vi.fn(),
  fullWorkspace: {
    value: {
      settings: {
        defaultExpanded: true,
        deleteNoteValuesWithoutConfirm: true,
        deleteNotesWithoutConfirm: false,
      },
    },
  },
  isDesktop: {
    value: true,
  },
  isMobile: {
    value: false,
  },
  move: vi.fn(),
  navigateTo: vi.fn(),
  remove: vi.fn(),
  resetCreation: vi.fn(),
  setPostAction: vi.fn(),
  setPreset: vi.fn(),
  showToast: vi.fn(),
  track: vi.fn(async (operation: () => unknown) => operation()),
  update: vi.fn(),
  workspaces: {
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

mockNuxtImport("navigateTo", () => mocks.navigateTo);
mockNuxtImport("useLocalePath", () => () => (path: string) => `/en${path}`);

vi.mock("~/stores/workspaces/values/notes/index.ts", () => ({
  default: () => ({
    copy: mocks.copy,
    duplicate: mocks.duplicate,
    move: mocks.move,
    remove: mocks.remove,
    update: mocks.update,
  }),
}));
vi.mock("~/stores/workspaces/index.js", () => ({
  default: () => ({
    workspaces: mocks.workspaces,
  }),
}));
vi.mock("~/stores/workspaces/creation.js", () => ({
  default: () => ({
    reset: mocks.resetCreation,
    setPostAction: mocks.setPostAction,
    setPreset: mocks.setPreset,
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
vi.mock("~/composables/useToast.js", () => ({
  default: () => ({
    show: mocks.showToast,
  }),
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

const NOTE_VALUE = {
  complete: false,
  createdAt: "2026-01-01T00:00:00.000Z",
  id: "value-id",
  noteId: "note-id",
  type: "text" as const,
  updatedAt: "2026-01-01T00:00:00.000Z",
  value: "First value",
};

describe("Note", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useSelectionStore().reset();
    useNotesUiStore().reset();
    mocks.fullWorkspace.value.settings.deleteNotesWithoutConfirm = false;
    mocks.createValue.mockResolvedValue({
      ok: true,
    });
    mocks.copy.mockResolvedValue({
      data: NOTE,
      ok: true,
    });
    mocks.move.mockResolvedValue({
      data: {
        ...NOTE,
        workspaceId: "target-id",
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
    mocks.workspaces.value = [
      {
        id: "workspace-id",
        name: "Current workspace",
        type: "notes",
      },
      {
        id: "target-id",
        name: "Target workspace",
        type: "notes",
      },
      {
        id: "other-type-id",
        name: "Other type",
        type: "other",
      },
    ];
  });

  async function mountNote(refresh = vi.fn(), note: NoteBaseWithValues = NOTE) {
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
        note,
      },
    });
    return {
      refresh,
      wrapper,
    };
  }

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

  it("keeps the expanded values at their natural height after their count changes", async () => {
    const { wrapper } = await mountNote(vi.fn(), {
      ...NOTE,
      values: [
        NOTE_VALUE,
      ],
    });
    const valuesList = wrapper.get("ul");
    Object.defineProperty(valuesList.element, "scrollHeight", {
      configurable: true,
      value: 64,
    });

    await wrapper.setProps({
      note: {
        ...NOTE,
        values: [
          NOTE_VALUE,
          {
            ...NOTE_VALUE,
            id: "second-value-id",
          },
        ],
      },
    });

    expect((valuesList.element as HTMLElement).style.maxHeight).toBe("none");
  });

  it("reacts to collapse-all and expand-all UI requests", async () => {
    const { wrapper } = await mountNote(vi.fn(), {
      ...NOTE,
      values: [
        NOTE_VALUE,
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
      values: [
        NOTE_VALUE,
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

  it("does not delete immediately when note confirmation is required", async () => {
    const { wrapper } = await mountNote();

    await wrapper.get('button[aria-haspopup="true"]').trigger("click");
    const deleteButton = wrapper.get('[data-action-log="note.delete.request"]');
    await deleteButton.trigger("pointerdown");
    await deleteButton.trigger("click");
    await flushPromises();

    expect(mocks.remove).not.toHaveBeenCalled();
  });

  it("deletes immediately when note confirmation is disabled", async () => {
    mocks.fullWorkspace.value.settings.deleteNotesWithoutConfirm = true;
    const { refresh, wrapper } = await mountNote();

    await wrapper.get('button[aria-haspopup="true"]').trigger("click");
    const deleteButton = wrapper.get('[data-action-log="note.delete.request"]');
    await deleteButton.trigger("pointerdown");
    await deleteButton.trigger("click");
    await flushPromises();

    expect(mocks.remove).toHaveBeenCalledWith("workspace-id", "note-id");
    expect(refresh).toHaveBeenCalledOnce();
    expect(wrapper.emitted("removed")).toHaveLength(1);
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

  it("shows the bordered create action and only other notes workspaces in the copy view", async () => {
    const { wrapper } = await mountNote();

    await wrapper.get('button[aria-haspopup="true"]').trigger("click");
    await wrapper.get('[data-action-log="note.copy.open"]').trigger("click");

    const createButton = wrapper.get(
      '[data-action-log="note.copy.createWorkspace"]',
    );
    const targets = wrapper.findAll('[data-action-log="note.copy"]');
    expect(wrapper.text()).toContain("Copy to workspace");
    expect(createButton.classes()).not.toContain("noBorder");
    expect(targets).toHaveLength(1);
    expect(targets[0]?.text()).toContain("Target workspace");
    expect(wrapper.text()).not.toContain("Current workspace");
    expect(wrapper.text()).not.toContain("Other type");
  });

  it("keeps the create action when no target workspace exists", async () => {
    mocks.workspaces.value = [
      {
        id: "workspace-id",
        name: "Current workspace",
        type: "notes",
      },
    ];
    const { wrapper } = await mountNote();

    await wrapper.get('button[aria-haspopup="true"]').trigger("click");
    await wrapper.get('[data-action-log="note.copy.open"]').trigger("click");

    expect(
      wrapper.get('[data-action-log="note.copy.createWorkspace"]').element
        .tagName,
    ).toBe("BUTTON");
    expect(wrapper.findAll('[data-action-log="note.copy"]')).toHaveLength(0);
  });

  it("returns to actions with Back and resets the copy view after close", async () => {
    const { wrapper } = await mountNote();
    const trigger = wrapper.get('button[aria-haspopup="true"]');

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

  it("copies to an existing workspace, shows success and closes the menu", async () => {
    const { wrapper } = await mountNote();
    await wrapper.get('button[aria-haspopup="true"]').trigger("click");
    await wrapper.get('[data-action-log="note.copy.open"]').trigger("click");

    await wrapper.get('[data-action-log="note.copy"]').trigger("click");
    await flushPromises();

    expect(mocks.copy).toHaveBeenCalledWith(
      "workspace-id",
      "note-id",
      "target-id",
    );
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
    await wrapper.get('button[aria-haspopup="true"]').trigger("click");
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
    await wrapper.get('button[aria-haspopup="true"]').trigger("click");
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

  it("stores the note snapshot and navigates to workspace creation", async () => {
    const { wrapper } = await mountNote();
    await wrapper.get('button[aria-haspopup="true"]').trigger("click");
    await wrapper.get('[data-action-log="note.copy.open"]').trigger("click");

    await wrapper
      .get('[data-action-log="note.copy.createWorkspace"]')
      .trigger("click");
    await flushPromises();

    expect(mocks.setPreset).toHaveBeenCalledWith({
      type: "notes",
      values: [
        {
          afterId: null,
          canBeComplete: true,
          createdAt: null,
          id: null,
          name: "Tasks",
          updatedAt: null,
          values: [],
          workspaceId: null,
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
    await wrapper.get('button[aria-haspopup="true"]').trigger("click");
    await wrapper.get('[data-action-log="note.copy.open"]').trigger("click");

    await wrapper
      .get('[data-action-log="note.copy.createWorkspace"]')
      .trigger("click");
    await flushPromises();

    expect(mocks.resetCreation).toHaveBeenCalledOnce();
  });

  it("moves to an existing workspace, refreshes and closes the menu", async () => {
    const { refresh, wrapper } = await mountNote();
    await wrapper.get('button[aria-haspopup="true"]').trigger("click");
    await wrapper.get('[data-action-log="note.move.open"]').trigger("click");
    expect(wrapper.text()).toContain("Move to workspace");

    await wrapper.get('[data-action-log="note.move"]').trigger("click");
    await flushPromises();

    expect(mocks.move).toHaveBeenCalledWith(
      "workspace-id",
      "note-id",
      "target-id",
    );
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
    await wrapper.get('button[aria-haspopup="true"]').trigger("click");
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
    await wrapper.get('button[aria-haspopup="true"]').trigger("click");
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

  it("stores a move intent and navigates to workspace creation", async () => {
    const { wrapper } = await mountNote();
    await wrapper.get('button[aria-haspopup="true"]').trigger("click");
    await wrapper.get('[data-action-log="note.move.open"]').trigger("click");

    await wrapper
      .get('[data-action-log="note.move.createWorkspace"]')
      .trigger("click");
    await flushPromises();

    expect(mocks.setPostAction).toHaveBeenCalledWith({
      data: {
        action: "moveNote",
        noteId: "note-id",
        sourceWorkspaceId: "workspace-id",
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
});
