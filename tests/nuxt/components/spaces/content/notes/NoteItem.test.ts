/**
 * Notes space tests.
 *
 * @module-tag space/notes
 */

import { mountSuspended } from "@nuxt/test-utils/runtime";
import { flushPromises } from "@vue/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { FILE_ENDPOINTS } from "~~/shared/constants/files.js";
import { SPACES_ENDPOINTS } from "~~/shared/constants/spaces/endpoints.js";

import createTarget from "~/utils/spaces/values/notes/uploads/createTarget.js";
import createFile from "~~/tests/helpers/files/__createBaseData.js";
import createTask from "~~/tests/helpers/uploads/__createTask.js";
import themePalette from "~~/tests/nuxt/helpers/themePalette.js";

import useSpacesStore from "~/stores/spaces/index.js";
import useUploadsStore from "~/stores/uploads/index.js";

import { notesRefreshKey } from "~/components/spaces/content/notes/provideInject.js";
import { ActiveSpaceDeleteActionRegistrationKey } from "~/components/spaces/provideInject.js";

import NoteItem from "~/components/spaces/content/notes/NoteItem.vue";
import NoteItemFile from "~/components/spaces/content/notes/NoteItemFile.vue";
import UiButton from "~/components/ui/Button/UiButton.vue";
import UiLinkButton from "~/components/ui/Button/UiLinkButton.vue";
import UiCheckbox from "~/components/ui/Checkbox/UiCheckbox.vue";
import UiConfirmDialog from "~/components/ui/ConfirmDialog/UiConfirmDialog.vue";
import UiEditableField from "~/components/ui/EditableField/UiEditableField.vue";
import UiIcon from "~/components/ui/Icon/UiIcon.vue";

const mocks = vi.hoisted(() => ({
  activeSpace: {
    value: {
      id: "space-id",
    },
  },
  clipboardImage: vi.fn(),
  toast: vi.fn(),
  copy: vi.fn(),
  duplicate: vi.fn(),
  fullSpace: {
    value: {
      id: "space-id",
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
  track: vi.fn((operation: () => unknown) => Promise.resolve(operation())),
  update: vi.fn(),
}));

vi.mock("~/utils/media/copyImage.js", () => ({
  default: mocks.clipboardImage,
}));
vi.mock("~/composables/useToast.js", () => ({
  default: () => ({
    show: mocks.toast,
  }),
}));
afterEach(() => vi.unstubAllGlobals());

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
  file: null,
  fileId: null,
  type: "text" as const,
  updatedAt: "2026-01-01T00:00:00.000Z",
  value: "First item",
};

let registeredDeleteAction: (() => boolean) | undefined;

describe("NoteItem", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.clearAllMocks();
    useUploadsStore().reset();
    mocks.activeSpace.value.id = "space-id";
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
    provide: Record<symbol, unknown> = {},
  ) {
    const wrapper = await mountSuspended(NoteItem, {
      global: {
        stubs: {
          teleport: true,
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

  it("renders independent links and edits the full original value from surrounding text", async () => {
    const { wrapper } = await mountItem();
    const value = "Документация: https://example.com/docs и www.example.org.";
    await wrapper.setProps({
      noteItem: {
        ...NOTE_ITEM,
        value,
      },
    });
    const links = wrapper.findAll('[data-action-log="noteItem.link.open"]');
    expect(links).toHaveLength(2);
    expect(links[0]?.attributes()).toMatchObject({
      href: "https://example.com/docs",
      rel: "noopener noreferrer",
      target: "_blank",
    });
    expect(links[1]?.attributes("href")).toBe("https://www.example.org/");
    expect(wrapper.find("button a, a button").exists()).toBe(false);
    expect(wrapper.findComponent(UiEditableField).element.textContent).toBe(
      value,
    );

    await links[0]?.trigger("click");
    await flushPromises();
    expect(wrapper.find("[contenteditable]").exists()).toBe(false);
    expect(wrapper.emitted("editStart")).toBeUndefined();
    expect(mocks.update).not.toHaveBeenCalled();

    await wrapper.get('[data-action-log="noteItem.edit"]').trigger("click");
    await flushPromises();
    expect(wrapper.get('[role="textbox"]').text()).toBe(value);
    expect(wrapper.find("a[href]").exists()).toBe(false);
    await wrapper.get('[role="textbox"]').trigger("keydown", {
      key: "Escape",
    });
    await flushPromises();
    expect(
      wrapper.findAll('[data-action-log="noteItem.link.open"]'),
    ).toHaveLength(2);
    wrapper.unmount();
  });

  it("edits a link-only item from its menu and preserves literal unsafe-looking text", async () => {
    const { wrapper } = await mountItem();
    await wrapper.setProps({
      noteItem: {
        ...NOTE_ITEM,
        value: "https://example.com/",
      },
    });
    expect(wrapper.find('[data-action-log="noteItem.edit"]').exists()).toBe(
      false,
    );
    await wrapper
      .get('[data-action-log="noteItem.menu.toggle"]')
      .trigger("click");
    await wrapper.get('[data-action-log="noteItem.edit"]').trigger("click");
    await flushPromises();
    expect(wrapper.get('[role="textbox"]').text()).toBe("https://example.com/");
    wrapper.get('[role="textbox"]').element.textContent =
      "<img src=x> javascript:alert(1)";
    await wrapper.get('[role="textbox"]').trigger("input");
    await wrapper.get('[role="textbox"]').trigger("keydown", {
      key: "Enter",
    });
    await flushPromises();
    expect(mocks.update).toHaveBeenCalledWith(
      "space-id",
      "note-id",
      "item-id",
      {
        value: "<img src=x> javascript:alert(1)",
      },
    );
    await wrapper.setProps({
      noteItem: {
        ...NOTE_ITEM,
        value: "<img src=x> javascript:alert(1)",
      },
    });
    expect(wrapper.find("img, a[href]").exists()).toBe(false);
    expect(wrapper.get('[data-action-log="noteItem.edit"]').text()).toBe(
      "<img src=x> javascript:alert(1)",
    );
    wrapper.unmount();
  });

  it("renders caption links and turns them into plain selectable text in selection mode", {
    tags: [
      "files",
    ],
  }, async () => {
    const { wrapper } = await mountItem();
    const file = createFile();
    const value = "Caption https://example.com/";
    await wrapper.setProps({
      noteItem: {
        ...NOTE_ITEM,
        file,
        fileId: file.id,
        type: "file",
        value,
      },
    });
    expect(
      wrapper.find('[data-action-log="noteItem.link.open"]').exists(),
    ).toBe(true);
    await wrapper.setProps({
      selectionActive: true,
    });
    expect(wrapper.find("a[href], [contenteditable]").exists()).toBe(false);
    expect(wrapper.text()).toContain(value);
    await wrapper
      .get('[data-action-log="noteItem.selection.toggle"]')
      .trigger("click");
    expect(wrapper.emitted("selectionToggle")).toEqual([
      [
        true,
      ],
    ]);
    expect(mocks.update).not.toHaveBeenCalled();
    wrapper.unmount();
  });

  it("chooses one replacement without changing the attachment and recreates its viewer after publication", {
    tags: [
      "files",
    ],
  }, async () => {
    const original = createFile();
    const itemId = createFile().id;
    const noteId = createFile().id;
    const spaceId = createFile().id;
    mocks.activeSpace.value.id = spaceId;
    const { wrapper } = await mountItem();
    const uploads = useUploadsStore();
    const enqueue = vi.spyOn(uploads, "enqueue").mockResolvedValue();
    await wrapper
      .get('[data-action-log="noteItem.menu.toggle"]')
      .trigger("click");
    expect(
      wrapper.find('[data-action-log="noteItem.replace.open"]').exists(),
    ).toBe(false);
    await wrapper.setProps({
      noteId,
      noteItem: {
        ...NOTE_ITEM,
        id: itemId,
        noteId,
        type: "file",
        file: original,
        fileId: original.id,
      },
    });
    const viewer = wrapper.findComponent(NoteItemFile).vm;
    const picker = wrapper.get('input[type="file"]');
    const click = vi
      .spyOn(picker.element as HTMLInputElement, "click")
      .mockImplementation(() => undefined);
    await wrapper
      .get('[data-action-log="noteItem.replace.open"]')
      .trigger("click");
    expect(click).toHaveBeenCalledOnce();
    expect(picker.attributes("multiple")).toBeUndefined();
    await picker.trigger("cancel");
    expect(enqueue).not.toHaveBeenCalled();
    await wrapper
      .get('[data-action-log="noteItem.menu.toggle"]')
      .trigger("click");
    await wrapper
      .get('[data-action-log="noteItem.replace.open"]')
      .trigger("click");
    const file = new File(
      [
        "replacement",
      ],
      "new.pdf",
      {
        type: "application/pdf",
      },
    );
    Object.defineProperty(picker.element, "files", {
      configurable: true,
      value: [
        file,
      ],
    });
    await picker.trigger("change");
    expect(enqueue).toHaveBeenCalledExactlyOnceWith(
      [
        file,
      ],
      createTarget({
        noteId,
        spaceId,
        replacement: {
          itemId,
          fileId: original.id,
        },
      }),
    );
    expect(wrapper.props("noteItem").fileId).toBe(original.id);
    expect(wrapper.props("noteItem").value).toBe(NOTE_ITEM.value);
    const published = createFile({
      name: "new.pdf",
      mime: "application/pdf",
    });
    await wrapper.setProps({
      noteItem: {
        ...wrapper.props("noteItem"),
        file: published,
        fileId: published.id,
        type: "pdf",
      },
    });
    expect(wrapper.findComponent(NoteItemFile).vm).not.toBe(viewer);
    wrapper.unmount();
  });

  it("blocks another replacement while its task is paused and enables it after cancellation", {
    tags: [
      "files",
    ],
  }, async () => {
    const file = createFile();
    const itemId = createFile().id;
    const noteId = createFile().id;
    const spaceId = createFile().id;
    mocks.activeSpace.value.id = spaceId;
    const { wrapper } = await mountItem();
    await wrapper.setProps({
      noteId,
      noteItem: {
        ...NOTE_ITEM,
        id: itemId,
        noteId,
        type: "file",
        file,
        fileId: file.id,
      },
    });
    const uploads = useUploadsStore();
    uploads.tasks = [
      createTask({
        status: "paused",
        target: createTarget({
          noteId,
          spaceId,
          replacement: {
            itemId,
            fileId: file.id,
          },
        }),
      }),
    ];
    await wrapper
      .get('[data-action-log="noteItem.menu.toggle"]')
      .trigger("click");
    expect(
      wrapper
        .get('[data-action-log="noteItem.replace.open"]')
        .attributes("disabled"),
    ).toBeDefined();
    uploads.tasks = [];
    await flushPromises();
    expect(
      wrapper
        .get('[data-action-log="noteItem.replace.open"]')
        .attributes("disabled"),
    ).toBeUndefined();
    wrapper.unmount();
  });

  it("offers a native original download in the file menu and edits its caption", {
    tags: [
      "files",
    ],
  }, async () => {
    const { wrapper } = await mountItem();
    const file = createFile();
    await wrapper.setProps({
      noteItem: {
        ...NOTE_ITEM,
        file,
        fileId: file.id,
        type: "file",
        value: "Caption",
      },
    });
    await wrapper
      .get('[data-action-log="noteItem.menu.toggle"]')
      .trigger("click");
    const download = wrapper.findComponent(UiLinkButton);
    expect(download.element.tagName).toBe("A");
    expect(download.attributes("href")).toBe(
      FILE_ENDPOINTS.CONTENT(file.id, true),
    );
    expect(download.attributes("download")).toBeDefined();
    expect(download.props("size")).toBe("--s-13");
    await wrapper.get('[data-action-log="noteItem.edit"]').trigger("click");
    await flushPromises();
    expect(wrapper.findComponent(UiEditableField).exists()).toBe(true);
    wrapper.findComponent(UiEditableField).vm.$emit("save", "");
    await flushPromises();
    expect(mocks.update).toHaveBeenCalledWith(
      "space-id",
      "note-id",
      "item-id",
      {
        value: "",
      },
    );
    expect(mocks.remove).not.toHaveBeenCalled();
    wrapper.unmount();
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

    const trashIcons = wrapper
      .findAllComponents(UiButton)
      .map((button) => button.props("icon"))
      .filter((icon) => icon?.icon === "delete");
    expect(trashIcons).toEqual([
      {
        icon: "delete",
        palette: "red",
        scale: 0.8,
        fixedState: true,
        state: "active",
      },
      {
        icon: "delete",
        palette: "red",
        fixedState: true,
        state: "active",
      },
    ]);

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

    await wrapper
      .get('[data-action-log="noteItem.copy.cancel"]')
      .trigger("click");
    expect(wrapper.find('[role="dialog"]').exists()).toBe(false);
    await wrapper.get('[aria-label="Note item actions"]').trigger("click");
    expect(
      wrapper.find('[data-action-log="noteItem.copy.open"]').exists(),
    ).toBe(true);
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
    expect(createSpace.text()).toBe("Create space");
    const [space, note] = wrapper.findAll('[role="combobox"]');
    expect(space?.text()).toContain("Current space (current)");
    await note?.trigger("click");
    expect(
      note?.findAll('[role="option"]').map((option) => option.text()),
    ).toEqual([
      "Untitled 1",
    ]);
  });

  it("loads an external space only after it is selected", async () => {
    const { wrapper } = await mountItem();
    mocks.request
      .mockResolvedValueOnce({
        data: [
          {
            id: "space-id",
            name: "Current space",
            type: "notes",
            updatedAt: "2026-01-01T00:00:00.000Z",
          },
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
    expect(wrapper.text()).toContain("Move to:");
    expect(mocks.request).toHaveBeenCalledTimes(1);
    await wrapper.get('[role="combobox"]').trigger("click");
    await wrapper.findAll('[role="option"]')[1]?.trigger("click");
    await flushPromises();
    expect(mocks.request).toHaveBeenLastCalledWith(
      SPACES_ENDPOINTS.GET_FULL("external-id"),
      {
        signal: expect.any(AbortSignal),
      },
      {
        signal: expect.any(AbortSignal),
      },
    );
    await wrapper.findAll('[role="combobox"]')[1]?.trigger("click");
    expect(
      wrapper.findAll('[role="combobox"]')[1]?.get('[role="option"]').text(),
    ).toBe("External note");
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
    await wrapper.findAll('[role="combobox"]')[1]?.trigger("click");
    await wrapper
      .findAll('[role="combobox"]')[1]
      ?.get('[role="option"]')
      .trigger("click");
    await wrapper.get('[data-action-log="noteItem.copy"]').trigger("click");
    await flushPromises();

    expect(mocks.copy).toHaveBeenCalledWith("space-id", "note-id", "item-id", {
      targetNoteId: "target-note-id",
      targetSpaceId: "space-id",
    });
    expect(refresh).toHaveBeenCalledOnce();
    expect(wrapper.find(".dropdown_panel").exists()).toBe(false);
  });
  it("themes item controls and preserves red active trash in both deletion entries", async () => {
    const theme = themePalette("blue");
    const { wrapper } = await mountItem(undefined, {}, theme.provide);
    expect(wrapper.getComponent(UiCheckbox).props("useThematicPalette")).toBe(
      true,
    );
    await wrapper
      .get('[data-action-log="noteItem.menu.toggle"]')
      .trigger("click");
    const buttons = wrapper.findAllComponents(UiButton);
    const deletions = buttons.filter(
      (button) =>
        button.attributes("data-action-log") === "noteItem.delete.request",
    );
    expect(deletions).toHaveLength(2);
    for (const button of deletions) {
      expect(button.props()).toMatchObject({
        palette: "red",
        useThematicPalette: false,
        noBackground: true,
        icon: {
          palette: "red",
          state: "active",
          fixedState: true,
        },
      });
    }
    const duplicate = buttons.find(
      (button) => button.attributes("data-action-log") === "noteItem.duplicate",
    );
    expect(duplicate?.props()).toMatchObject({
      useThematicPalette: true,
      noBackground: true,
    });
    expect(duplicate?.getComponent(UiIcon).props("palette")).toBe("blue");
    theme.palette.value = "forest";
    await wrapper.vm.$nextTick();
    expect(duplicate?.getComponent(UiIcon).props("palette")).toBe("forest");
    for (const button of deletions) {
      expect(button.getComponent(UiIcon).props("palette")).toBe("red");
    }
    expect(mocks.remove).not.toHaveBeenCalled();
    wrapper.unmount();
  });
  it("blocks duplicate value saves and restores a failed draft after loading for retry", async () => {
    const { wrapper, refresh } = await mountItem();
    let fail: ((result: unknown) => void) | undefined;
    mocks.update.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          fail = resolve;
        }),
    );
    const field = wrapper.getComponent(UiEditableField);
    await field.vm.startEditing("Retry draft");
    await field.get('[role="textbox"]').trigger("focusout");
    field.vm.$emit("save", "Duplicate");
    await flushPromises();
    expect(mocks.update).toHaveBeenCalledOnce();
    expect(field.props("isLoading")).toBe(true);
    fail?.({
      ok: false,
      error: {
        cancelled: false,
        code: 500,
        message: null,
      },
    });
    await flushPromises();
    expect(field.props("isLoading")).toBe(false);
    expect(field.get('[role="textbox"]').text()).toBe("Retry draft");
    await field.get('[role="textbox"]').trigger("keydown", {
      key: "Enter",
    });
    await flushPromises();
    expect(mocks.update).toHaveBeenCalledTimes(2);
    expect(refresh).toHaveBeenCalledOnce();
    wrapper.unmount();
  });

  it.each([
    "cancelled",
    "unauthorized",
    "space",
    "note",
    "item",
    "unmount",
  ])("does not restore an obsolete item draft after %s", async (reason) => {
    const { wrapper } = await mountItem();
    let fail: ((result: unknown) => void) | undefined;
    mocks.update.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          fail = resolve;
        }),
    );
    const field = wrapper.getComponent(UiEditableField);
    await field.vm.startEditing("Old draft");
    await field.get('[role="textbox"]').trigger("focusout");
    if (reason === "space") {
      mocks.activeSpace.value.id = "other-space";
    }
    if (reason === "note") {
      await wrapper.setProps({
        noteId: "other-note",
      });
    }
    if (reason === "item") {
      await wrapper.setProps({
        noteItem: {
          ...NOTE_ITEM,
          id: "other-item",
        },
      });
    }
    if (reason === "unmount") {
      wrapper.unmount();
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
    if (reason !== "unmount") {
      expect(wrapper.find("[contenteditable]").exists()).toBe(false);
      wrapper.unmount();
    }
  });
  it("opens an empty attachment caption from its menu and saves without offering deletion", {
    tags: [
      "files",
    ],
  }, async () => {
    const { wrapper } = await mountItem();
    const file = createFile();
    await wrapper.setProps({
      noteItem: {
        ...NOTE_ITEM,
        file,
        fileId: file.id,
        type: "file",
        value: "",
      },
    });
    await wrapper
      .get('[data-action-log="noteItem.menu.toggle"]')
      .trigger("click");
    await wrapper.get('[data-action-log="noteItem.edit"]').trigger("click");
    const editor = wrapper.get('[role="textbox"]');
    expect(editor.text()).toBe("");
    await editor.trigger("keydown", {
      key: "Backspace",
    });
    expect(wrapper.getComponent(UiConfirmDialog).props("modelValue")).toBe(
      false,
    );
    expect(mocks.remove).not.toHaveBeenCalled();
    editor.element.textContent = "New caption";
    await editor.trigger("input");
    await editor.trigger("focusout");
    await flushPromises();
    expect(mocks.update).toHaveBeenCalledWith(
      "space-id",
      "note-id",
      "item-id",
      {
        value: "New caption",
      },
    );
    wrapper.unmount();
  });
  it("copies the full text unchanged and keeps native denial retryable", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal(
      "navigator",
      new Proxy(navigator, {
        get: (target, key) =>
          key === "clipboard"
            ? {
                writeText,
              }
            : Reflect.get(target, key),
      }),
    );
    const { wrapper } = await mountItem();
    const value = "First line\nSecond  line";
    await wrapper.setProps({
      noteItem: {
        ...NOTE_ITEM,
        value,
      },
    });
    await wrapper
      .get('[data-action-log="noteItem.menu.toggle"]')
      .trigger("click");
    expect(
      wrapper
        .find('[data-action-log="noteItem.clipboard.image.copy"]')
        .exists(),
    ).toBe(false);
    await wrapper
      .get('[data-action-log="noteItem.clipboard.text.copy"]')
      .trigger("click");
    await flushPromises();
    expect(writeText).toHaveBeenCalledWith(value);
    expect(mocks.toast).toHaveBeenCalledWith(
      expect.objectContaining({
        type: "success",
      }),
    );
    await wrapper
      .get('[data-action-log="noteItem.menu.toggle"]')
      .trigger("click");
    writeText.mockRejectedValueOnce(
      new DOMException("Denied", "NotAllowedError"),
    );
    await wrapper
      .get('[data-action-log="noteItem.clipboard.text.copy"]')
      .trigger("click");
    await flushPromises();
    expect(mocks.toast).toHaveBeenLastCalledWith(
      expect.objectContaining({
        type: "error",
      }),
    );
    expect(
      wrapper
        .get('[data-action-log="noteItem.clipboard.text.copy"]')
        .attributes("disabled"),
    ).toBeUndefined();
    wrapper.unmount();
  });

  it("offers separate image/caption actions, hides empty captions and cancels stale copying", {
    tags: [
      "files",
    ],
  }, async () => {
    const { wrapper } = await mountItem();
    const file = createFile({
      mime: "image/png",
    });
    const image = {
      ...NOTE_ITEM,
      file,
      fileId: file.id,
      type: "image" as const,
      value: "",
    };
    await wrapper.setProps({
      noteItem: image,
    });
    await wrapper
      .get('[data-action-log="noteItem.menu.toggle"]')
      .trigger("click");
    expect(
      wrapper.find('[data-action-log="noteItem.clipboard.text.copy"]').exists(),
    ).toBe(false);
    expect(
      wrapper
        .find('[data-action-log="noteItem.clipboard.image.copy"]')
        .exists(),
    ).toBe(true);
    await wrapper.setProps({
      noteItem: {
        ...image,
        value: "Caption",
      },
    });
    expect(
      wrapper.find('[data-action-log="noteItem.clipboard.text.copy"]').exists(),
    ).toBe(true);
    let finish: (() => void) | undefined;
    mocks.clipboardImage.mockImplementationOnce(
      () =>
        new Promise<void>((resolve) => {
          finish = resolve;
        }),
    );
    await wrapper
      .get('[data-action-log="noteItem.clipboard.image.copy"]')
      .trigger("click");
    const signal = mocks.clipboardImage.mock.calls[0]?.[1] as AbortSignal;
    expect(
      wrapper
        .get('[data-action-log="noteItem.clipboard.image.copy"]')
        .attributes(),
    ).toHaveProperty("disabled");
    wrapper.unmount();
    expect(signal.aborted).toBe(true);
    finish?.();
    await flushPromises();
    expect(mocks.toast).not.toHaveBeenCalled();
  });

  it.each([
    "audio",
    "video",
    "pdf",
    "file",
  ] as const)(
    "does not expose clipboard file actions for %s",
    {
      tags: [
        "files",
      ],
    },
    async (type) => {
      const { wrapper } = await mountItem();
      const file = createFile();
      await wrapper.setProps({
        noteItem: {
          ...NOTE_ITEM,
          file,
          fileId: file.id,
          type,
          value: "Caption",
        },
      });
      await wrapper
        .get('[data-action-log="noteItem.menu.toggle"]')
        .trigger("click");
      expect(
        wrapper
          .find('[data-action-log="noteItem.clipboard.image.copy"]')
          .exists(),
      ).toBe(false);
      expect(
        wrapper
          .find('[data-action-log="noteItem.clipboard.text.copy"]')
          .exists(),
      ).toBe(false);
      wrapper.unmount();
    },
  );
});
