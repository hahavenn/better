import { mountSuspended } from "@nuxt/test-utils/runtime";
import { flushPromises } from "@vue/test-utils";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { SPACES_ENDPOINTS } from "~~/shared/constants/spaces/endpoints.js";

import useSpacesStore from "~/stores/spaces/index.js";

import { notesRefreshKey } from "~/components/spaces/content/notes/provideInject.js";
import { ActiveSpaceDeleteActionRegistrationKey } from "~/components/spaces/provideInject.js";

import NoteItem from "~/components/spaces/content/notes/NoteItem.vue";
import UiCheckbox from "~/components/ui/Checkbox/UiCheckbox.vue";
import UiConfirmDialog from "~/components/ui/ConfirmDialog/UiConfirmDialog.vue";
import UiEditableField from "~/components/ui/EditableField/UiEditableField.vue";

const mocks = vi.hoisted(() => ({
  activeSpace: {
    value: {
      id: "space-id",
    },
  },
  copy: vi.fn(),
  duplicate: vi.fn(),
  fullSpace: {
    value: {
      settings: {
        deleteNoteItemsWithoutConfirm: false,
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

vi.mock("~/stores/spaces/values/notes/items/noteItems.js", () => ({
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
vi.mock("~/composables/useActiveSpace.js", () => ({
  default: () => mocks.activeSpace,
}));
vi.mock("~/composables/useContainerLoading.ts", () => ({
  default: () => ({
    track: mocks.track,
  }),
}));
vi.mock("~/composables/useNotesFullSpace.js", () => ({
  default: () => mocks.fullSpace,
}));

const NOTE_ITEM = {
  complete: false,
  createdAt: "2026-01-01T00:00:00.000Z",
  id: "item-id",
  noteId: "note-id",
  type: "text" as const,
  updatedAt: "2026-01-01T00:00:00.000Z",
  value: "First item",
};

let registeredDeleteAction: (() => boolean) | undefined;

describe("NoteItem", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    registeredDeleteAction = undefined;
    mocks.fullSpace.value.settings.deleteNoteItemsWithoutConfirm = false;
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

  async function mountItem(
    refresh = vi.fn(),
    selection: {
      active?: boolean;
      selected?: boolean;
    } = {},
  ) {
    const wrapper = await mountSuspended(NoteItem, {
      global: {
        provide: {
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
          [notesRefreshKey as symbol]: refresh,
        },
      },
      props: {
        canBeComplete: true,
        noteId: "note-id",
        noteItem: NOTE_ITEM,
        palette: "neutral",
        selected: selection.selected ?? false,
        selectionActive: selection.active ?? false,
      },
    });
    return {
      refresh,
      wrapper,
    };
  }

  it("updates completion and refreshes after success", async () => {
    const { refresh, wrapper } = await mountItem();

    wrapper.findComponent(UiCheckbox).vm.$emit("toggle", true);
    await flushPromises();

    expect(mocks.update).toHaveBeenCalledWith(
      "space-id",
      "note-id",
      "item-id",
      {
        complete: true,
      },
    );
    expect(refresh).toHaveBeenCalledOnce();
  });

  it("replaces item editing with a full-row selection control", async () => {
    const { wrapper } = await mountItem(vi.fn(), {
      active: true,
      selected: true,
    });
    const selection = wrapper.get(
      '[data-action-log="noteItem.selection.toggle"]',
    );

    expect(selection.attributes("role")).toBe("checkbox");
    expect(selection.attributes("aria-checked")).toBe("true");
    expect(wrapper.findComponent(UiEditableField).exists()).toBe(false);
    expect(
      wrapper.find('[data-action-log="noteItem.delete.request"]').exists(),
    ).toBe(false);

    await selection.trigger("click");

    expect(wrapper.emitted("selectionToggle")).toEqual([
      [
        false,
      ],
    ]);
  });

  it("saves non-empty edited text", async () => {
    const { wrapper } = await mountItem();

    wrapper.findComponent(UiEditableField).vm.$emit("save", "Changed");
    await flushPromises();

    expect(mocks.update).toHaveBeenCalledWith(
      "space-id",
      "note-id",
      "item-id",
      {
        value: "Changed",
      },
    );
  });

  it("deletes immediately from the quick action when confirmation is disabled", async () => {
    mocks.fullSpace.value.settings.deleteNoteItemsWithoutConfirm = true;
    const { wrapper } = await mountItem();

    await wrapper
      .get('[data-action-log="noteItem.delete.request"]')
      .trigger("click");
    await flushPromises();

    expect(mocks.remove).toHaveBeenCalledWith("space-id", "note-id", "item-id");
    expect(wrapper.emitted("removed")).toHaveLength(1);
  });

  it("opens a confirmation dialog from the quick action when required", async () => {
    const { wrapper } = await mountItem();

    const deleteAction = wrapper.get(
      '[data-action-log="noteItem.delete.request"]',
    );
    expect(deleteAction.attributes("aria-label")).toBe("Delete note item");

    await deleteAction.trigger("click");
    await wrapper.vm.$nextTick();

    expect(wrapper.findComponent(UiConfirmDialog).props("modelValue")).toBe(
      true,
    );
    expect(mocks.remove).not.toHaveBeenCalled();
  });

  it("keeps the editable-field deletion on the same confirmation flow", async () => {
    const { wrapper } = await mountItem();

    wrapper.findComponent(UiEditableField).vm.$emit("delete");
    await wrapper.vm.$nextTick();

    expect(wrapper.findComponent(UiConfirmDialog).props("modelValue")).toBe(
      true,
    );
    expect(mocks.remove).not.toHaveBeenCalled();
  });

  it("shows loading and blocks repeated quick deletion requests", async () => {
    mocks.fullSpace.value.settings.deleteNoteItemsWithoutConfirm = true;
    const removeRequest = Promise.withResolvers<{
      ok: true;
    }>();
    mocks.remove.mockReturnValueOnce(removeRequest.promise);
    const { wrapper } = await mountItem();
    const deleteAction = wrapper.get(
      '[data-action-log="noteItem.delete.request"]',
    );

    await deleteAction.trigger("click");
    await wrapper.vm.$nextTick();

    expect(deleteAction.attributes("aria-busy")).toBe("true");
    expect(deleteAction.attributes("disabled")).toBeDefined();

    await deleteAction.trigger("click");
    expect(mocks.remove).toHaveBeenCalledOnce();

    removeRequest.resolve({
      ok: true,
    });
    await flushPromises();
  });

  it("offers deletion from both the quick action and the item actions menu", async () => {
    const { wrapper } = await mountItem();

    await wrapper.get('[aria-label="Note item actions"]').trigger("click");

    const deleteActions = wrapper.findAll(
      '[data-action-log="noteItem.delete.request"]',
    );

    expect(deleteActions).toHaveLength(2);
    expect(deleteActions[0]?.attributes("aria-label")).toBe("Delete note item");
    expect(deleteActions[1]?.text()).toBe("Delete note item");

    await deleteActions[1]?.trigger("click");
    await wrapper.vm.$nextTick();

    expect(wrapper.findComponent(UiConfirmDialog).props("modelValue")).toBe(
      true,
    );
    expect(mocks.remove).not.toHaveBeenCalled();
  });

  it("routes Delete from the open item menu without bubbling to the space", async () => {
    const { wrapper } = await mountItem();
    document.body.append(wrapper.element);
    const trigger = wrapper.get('[aria-label="Note item actions"]');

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
      expect(wrapper.findComponent(UiConfirmDialog).props("modelValue")).toBe(
        true,
      );
      expect(mocks.remove).not.toHaveBeenCalled();
    } finally {
      document.removeEventListener("keydown", documentKeydown);
      wrapper.unmount();
    }
  });

  it("registers the open item menu as a focus-independent Delete owner", async () => {
    const { wrapper } = await mountItem();

    await wrapper.get('[aria-label="Note item actions"]').trigger("click");

    expect(registeredDeleteAction?.()).toBe(true);
    await wrapper.vm.$nextTick();

    expect(wrapper.findComponent(UiConfirmDialog).props("modelValue")).toBe(
      true,
    );
    expect(mocks.remove).not.toHaveBeenCalled();
  });

  it("leaves Delete to the global handler when the item menu is closed", async () => {
    const { wrapper } = await mountItem();
    document.body.append(wrapper.element);
    const trigger = wrapper.get('[aria-label="Note item actions"]');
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
      expect(wrapper.findComponent(UiConfirmDialog).props("modelValue")).toBe(
        false,
      );
      expect(mocks.remove).not.toHaveBeenCalled();
    } finally {
      document.removeEventListener("keydown", documentKeydown);
      wrapper.unmount();
    }
  });

  it("keeps repeated Delete from bubbling while immediate item deletion is pending", async () => {
    mocks.fullSpace.value.settings.deleteNoteItemsWithoutConfirm = true;
    const removeRequest = Promise.withResolvers<{
      ok: true;
    }>();
    mocks.remove.mockReturnValueOnce(removeRequest.promise);
    const { wrapper } = await mountItem();
    document.body.append(wrapper.element);
    const trigger = wrapper.get('[aria-label="Note item actions"]');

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

  it("returns from target spaces to the item actions", async () => {
    const { wrapper } = await mountItem();

    await wrapper.get('[aria-label="Note item actions"]').trigger("click");
    await wrapper
      .get('[data-action-log="noteItem.copy.open"]')
      .trigger("click");

    expect(wrapper.text()).toContain("Copy to space");
    const back = wrapper.get('[data-action-log="noteItem.copy.space.back"]');
    expect(back.text()).toBe("Back");
    await back.trigger("click");

    expect(
      wrapper.find('[data-action-log="noteItem.copy.space.back"]').exists(),
    ).toBe(false);
    expect(
      wrapper.get('[data-action-log="noteItem.copy.open"]').element.tagName,
    ).toBe("BUTTON");
  });

  it("marks the current space and excludes the source note", async () => {
    const { wrapper } = await mountItem();
    mocks.request.mockResolvedValueOnce({
      data: [
        {
          id: "space-id",
          name: "Current space",
          type: "notes",
          updatedAt: "2026-01-01T00:00:00.000Z",
        },
      ],
      ok: true,
    });
    await useSpacesStore().fetch();

    await wrapper.get('[aria-label="Note item actions"]').trigger("click");
    await wrapper
      .get('[data-action-log="noteItem.copy.open"]')
      .trigger("click");
    const createSpace = wrapper.get(
      '[data-action-log="noteItem.copy.createSpace"]',
    );
    const current = wrapper.get('[aria-label="Current: Current space"]');

    expect(createSpace.classes()).not.toContain("active");
    expect(createSpace.classes()).not.toContain("noBorder");
    expect(current.classes()).toContain("active");
    expect(current.text()).toContain("Current space");
    expect(current.find(".ui_icon").exists()).toBe(true);

    await current.trigger("click");
    expect(wrapper.text()).not.toContain("Source note");
    expect(wrapper.text()).toContain("Notes in “Current space”");
    expect(wrapper.text()).toContain("Untitled");
  });

  it("loads an external space only after it is selected", async () => {
    const { wrapper } = await mountItem();
    mocks.request
      .mockResolvedValueOnce({
        data: [
          {
            id: "external-id",
            name: "External space",
            type: "notes",
            updatedAt: "2026-01-01T00:00:00.000Z",
          },
        ],
        ok: true,
      })
      .mockResolvedValueOnce({
        data: {
          id: "external-id",
          name: "External space",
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
    await useSpacesStore().fetch();

    await wrapper.get('[aria-label="Note item actions"]').trigger("click");
    await wrapper
      .get('[data-action-log="noteItem.move.open"]')
      .trigger("click");
    expect(wrapper.text()).toContain("Move to space");
    expect(mocks.request).toHaveBeenCalledTimes(1);

    await wrapper
      .get('[data-action-log="noteItem.move.space.select"]')
      .trigger("click");
    await flushPromises();

    expect(mocks.request).toHaveBeenLastCalledWith(
      SPACES_ENDPOINTS.GET_FULL("external-id"),
      undefined,
      undefined,
    );
    expect(wrapper.text()).toContain("External note");
  });

  it("refreshes the current space after copying to its note", async () => {
    const { refresh, wrapper } = await mountItem();
    mocks.request.mockResolvedValueOnce({
      data: [
        {
          id: "space-id",
          name: "Current space",
          type: "notes",
          updatedAt: "2026-01-01T00:00:00.000Z",
        },
      ],
      ok: true,
    });
    await useSpacesStore().fetch();

    await wrapper.get('[aria-label="Note item actions"]').trigger("click");
    await wrapper
      .get('[data-action-log="noteItem.copy.open"]')
      .trigger("click");
    await wrapper.get('[aria-label="Current: Current space"]').trigger("click");
    await wrapper.get('[data-action-log="noteItem.copy"]').trigger("click");
    await flushPromises();

    expect(mocks.copy).toHaveBeenCalledWith("space-id", "note-id", "item-id", {
      targetNoteId: "target-note-id",
      targetSpaceId: "space-id",
    });
    expect(refresh).toHaveBeenCalledOnce();
    expect(wrapper.find(".dropdown_panel").exists()).toBe(false);
  });
});
