import { mountSuspended } from "@nuxt/test-utils/runtime";
import { flushPromises } from "@vue/test-utils";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { WORKSPACES_ENDPOINTS } from "~~/shared/constants/workspaces/endpoints.js";

import useWorkspacesStore from "~/stores/workspaces/index.js";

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
  copy: vi.fn(),
  duplicate: vi.fn(),
  fullWorkspace: {
    value: {
      settings: {
        deleteNoteValuesWithoutConfirm: false,
        deleteNotesWithoutConfirm: true,
      },
      type: "notes",
      values: [
        {
          id: "note-id",
          name: "Source note",
        },
        {
          id: "target-note-id",
          name: null,
        },
      ],
    },
  },
  move: vi.fn(),
  remove: vi.fn(),
  request: vi.fn(),
  track: vi.fn(async (operation: () => unknown) => operation()),
  update: vi.fn(),
}));

vi.mock("~/stores/workspaces/values/notes/values/notesValues.js", () => ({
  default: () => ({
    copy: mocks.copy,
    duplicate: mocks.duplicate,
    move: mocks.move,
    remove: mocks.remove,
    update: mocks.update,
  }),
}));
vi.mock("~/composables/useSafeFetch.ts", () => ({
  default: () => mocks.request,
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
    mocks.fullWorkspace.value.settings.deleteNoteValuesWithoutConfirm = false;
    mocks.update.mockResolvedValue({
      ok: true,
    });
    mocks.duplicate.mockResolvedValue({
      ok: true,
    });
    mocks.remove.mockResolvedValue({
      ok: true,
    });
    mocks.copy.mockResolvedValue({
      ok: true,
    });
    mocks.move.mockResolvedValue({
      ok: true,
    });
    mocks.request.mockReset().mockResolvedValue({
      data: [],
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
    mocks.fullWorkspace.value.settings.deleteNoteValuesWithoutConfirm = true;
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

  it("returns from target workspaces to the value actions", async () => {
    const { wrapper } = await mountValue();

    await wrapper.get('[aria-label="Note value actions"]').trigger("click");
    await wrapper
      .get('[data-action-log="noteValue.copy.open"]')
      .trigger("click");

    expect(wrapper.text()).toContain("Copy to workspace");
    const back = wrapper.get(
      '[data-action-log="noteValue.copy.workspace.back"]',
    );
    expect(back.text()).toBe("Back");
    await back.trigger("click");

    expect(
      wrapper
        .find('[data-action-log="noteValue.copy.workspace.back"]')
        .exists(),
    ).toBe(false);
    expect(
      wrapper.get('[data-action-log="noteValue.copy.open"]').element.tagName,
    ).toBe("BUTTON");
  });

  it("marks the current workspace and excludes the source note", async () => {
    const { wrapper } = await mountValue();
    mocks.request.mockResolvedValueOnce({
      data: [
        {
          id: "workspace-id",
          name: "Current workspace",
          type: "notes",
          updatedAt: "2026-01-01T00:00:00.000Z",
        },
      ],
      ok: true,
    });
    await useWorkspacesStore().fetch();

    await wrapper.get('[aria-label="Note value actions"]').trigger("click");
    await wrapper
      .get('[data-action-log="noteValue.copy.open"]')
      .trigger("click");
    const createWorkspace = wrapper.get(
      '[data-action-log="noteValue.copy.createWorkspace"]',
    );
    const current = wrapper.get('[aria-label="Current: Current workspace"]');

    expect(createWorkspace.classes()).not.toContain("active");
    expect(createWorkspace.classes()).not.toContain("noBorder");
    expect(current.classes()).toContain("active");
    expect(current.text()).toContain("Current workspace");
    expect(current.find(".ui_icon").exists()).toBe(true);

    await current.trigger("click");
    expect(wrapper.text()).not.toContain("Source note");
    expect(wrapper.text()).toContain("Notes in “Current workspace”");
    expect(wrapper.text()).toContain("Untitled");
  });

  it("loads an external workspace only after it is selected", async () => {
    const { wrapper } = await mountValue();
    mocks.request
      .mockResolvedValueOnce({
        data: [
          {
            id: "external-id",
            name: "External workspace",
            type: "notes",
            updatedAt: "2026-01-01T00:00:00.000Z",
          },
        ],
        ok: true,
      })
      .mockResolvedValueOnce({
        data: {
          id: "external-id",
          name: "External workspace",
          type: "notes",
          values: [
            {
              id: "external-note-id",
              name: "External note",
            },
          ],
        },
        ok: true,
      });
    await useWorkspacesStore().fetch();

    await wrapper.get('[aria-label="Note value actions"]').trigger("click");
    await wrapper
      .get('[data-action-log="noteValue.move.open"]')
      .trigger("click");
    expect(wrapper.text()).toContain("Move to workspace");
    expect(mocks.request).toHaveBeenCalledTimes(1);

    await wrapper
      .get('[data-action-log="noteValue.move.workspace.select"]')
      .trigger("click");
    await flushPromises();

    expect(mocks.request).toHaveBeenLastCalledWith(
      WORKSPACES_ENDPOINTS.GET_FULL("external-id"),
      undefined,
      undefined,
    );
    expect(wrapper.text()).toContain("External note");
  });

  it("refreshes the current workspace after copying to its note", async () => {
    const { refresh, wrapper } = await mountValue();
    mocks.request.mockResolvedValueOnce({
      data: [
        {
          id: "workspace-id",
          name: "Current workspace",
          type: "notes",
          updatedAt: "2026-01-01T00:00:00.000Z",
        },
      ],
      ok: true,
    });
    await useWorkspacesStore().fetch();

    await wrapper.get('[aria-label="Note value actions"]').trigger("click");
    await wrapper
      .get('[data-action-log="noteValue.copy.open"]')
      .trigger("click");
    await wrapper
      .get('[aria-label="Current: Current workspace"]')
      .trigger("click");
    await wrapper.get('[data-action-log="noteValue.copy"]').trigger("click");
    await flushPromises();

    expect(mocks.copy).toHaveBeenCalledWith(
      "workspace-id",
      "note-id",
      "value-id",
      {
        targetNoteId: "target-note-id",
        targetWorkspaceId: "workspace-id",
      },
    );
    expect(refresh).toHaveBeenCalledOnce();
    expect(wrapper.find(".dropdown_panel").exists()).toBe(false);
  });
});
