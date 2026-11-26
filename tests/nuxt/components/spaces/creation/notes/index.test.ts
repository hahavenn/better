/**
 * Notes space tests.
 *
 * @module-tag space/notes
 */
import { mountSuspended } from "@nuxt/test-utils/runtime";
import { flushPromises } from "@vue/test-utils";
import { beforeEach, describe, expect, it, vi } from "vitest";

import SpaceNotesCreationPostAction from "~/components/spaces/creation/notes/index.vue";

const { moveItemMock, moveItemsMock, moveManyMock, moveMock, showToastMock } =
  vi.hoisted(() => ({
    moveItemMock: vi.fn(),
    moveItemsMock: vi.fn(),
    moveManyMock: vi.fn(),
    moveMock: vi.fn(),
    showToastMock: vi.fn(),
  }));
vi.mock("~/stores/spaces/values/notes/items/noteItems.js", () => ({
  default: () => ({
    move: moveItemMock,
    moveMany: moveItemsMock,
  }),
}));

vi.mock("~/stores/spaces/values/notes/index.js", () => ({
  default: () => ({
    move: moveMock,
    moveMany: moveManyMock,
  }),
}));
vi.mock("~/composables/useToast.js", () => ({
  default: () => ({
    show: showToastMock,
  }),
}));

const ACTION = {
  action: "moveNote",
  noteId: "note-id",
  sourceSpaceId: "source-id",
};

describe("SpaceNotesCreationPostAction", () => {
  beforeEach(() => {
    moveMock.mockReset().mockResolvedValue({
      data: {},
      ok: true,
    });
    moveManyMock.mockReset().mockResolvedValue({
      data: [],
      ok: true,
    });
    moveItemMock.mockReset().mockResolvedValue({
      data: {},
      ok: true,
    });
    moveItemsMock.mockReset().mockResolvedValue({
      data: [],
      ok: true,
    });
    showToastMock.mockReset();
  });

  it("moves the note and reports completion", async () => {
    const wrapper = await mountSuspended(SpaceNotesCreationPostAction, {
      props: {
        data: ACTION,
        spaceId: "target-id",
      },
    });
    await flushPromises();

    expect(moveMock).toHaveBeenCalledWith("source-id", "note-id", "target-id", {
      onError: "silent",
    });
    expect(showToastMock).toHaveBeenCalledWith({
      description: "Note moved",
      type: "success",
    });
    expect(wrapper.emitted("completed")).toEqual([
      [
        false,
      ],
    ]);
  });

  it("reports a partial failure and allows normal completion", async () => {
    moveMock.mockResolvedValue({
      error: {
        code: 500,
        message: null,
      },
      ok: false,
    });

    const wrapper = await mountSuspended(SpaceNotesCreationPostAction, {
      props: {
        data: ACTION,
        spaceId: "target-id",
      },
    });
    await flushPromises();

    expect(showToastMock).toHaveBeenCalledWith({
      description:
        "Space created, but the note could not be moved. The note remains in its original space",
      type: "error",
    });
    expect(wrapper.emitted("completed")).toEqual([
      [
        false,
      ],
    ]);
  });

  it("moves an item into a new untitled note", async () => {
    const wrapper = await mountSuspended(SpaceNotesCreationPostAction, {
      props: {
        data: {
          action: "moveNoteItem",
          noteId: "note-id",
          noteItemId: "item-id",
          sourceSpaceId: "source-id",
        },
        spaceId: "target-id",
      },
    });
    await flushPromises();

    expect(moveItemMock).toHaveBeenCalledWith(
      "source-id",
      "note-id",
      "item-id",
      {
        targetNoteId: null,
        targetSpaceId: "target-id",
      },
      {
        onError: "silent",
      },
    );
    expect(showToastMock).toHaveBeenCalledWith({
      description: "Note item moved",
      type: "success",
    });
    expect(wrapper.emitted("completed")).toEqual([
      [
        false,
      ],
    ]);
  });

  it("leaves session-ending navigation to the centralized lifecycle", async () => {
    moveMock.mockResolvedValue({
      error: {
        code: 401,
        message: null,
      },
      ok: false,
    });

    const wrapper = await mountSuspended(SpaceNotesCreationPostAction, {
      props: {
        data: ACTION,
        spaceId: "target-id",
      },
    });
    await flushPromises();

    expect(showToastMock).not.toHaveBeenCalled();
    expect(wrapper.emitted("completed")).toEqual([
      [
        true,
      ],
    ]);
  });

  it("ignores invalid type-owned action data", async () => {
    const wrapper = await mountSuspended(SpaceNotesCreationPostAction, {
      props: {
        data: {
          action: "unknown",
        },
        spaceId: "target-id",
      },
    });
    await flushPromises();

    expect(moveMock).not.toHaveBeenCalled();
    expect(showToastMock).not.toHaveBeenCalled();
    expect(wrapper.emitted("completed")).toEqual([
      [
        false,
      ],
    ]);
  });

  it("moves several notes and reports completion", async () => {
    const wrapper = await mountSuspended(SpaceNotesCreationPostAction, {
      props: {
        data: {
          action: "moveNotes",
          noteIds: [
            "first-note-id",
            "second-note-id",
          ],
          sourceSpaceId: "source-id",
        },
        spaceId: "target-id",
      },
    });
    await flushPromises();

    expect(moveManyMock).toHaveBeenCalledWith(
      "source-id",
      [
        "first-note-id",
        "second-note-id",
      ],
      "target-id",
      {
        onError: "silent",
      },
    );
    expect(showToastMock).toHaveBeenCalledWith({
      description: "Notes moved",
      type: "success",
    });
    expect(wrapper.emitted("completed")).toEqual([
      [
        false,
      ],
    ]);
  });

  it("moves several items into one generated target note", async () => {
    const wrapper = await mountSuspended(SpaceNotesCreationPostAction, {
      props: {
        data: {
          action: "moveNoteItems",
          noteId: "note-id",
          noteItemIds: [
            "first-item-id",
            "second-item-id",
          ],
          sourceSpaceId: "source-id",
        },
        spaceId: "target-id",
      },
    });
    await flushPromises();

    expect(moveItemsMock).toHaveBeenCalledWith(
      "source-id",
      "note-id",
      {
        noteItemIds: [
          "first-item-id",
          "second-item-id",
        ],
        targetNoteId: null,
        targetSpaceId: "target-id",
      },
      {
        onError: "silent",
      },
    );
    expect(showToastMock).toHaveBeenCalledWith({
      description: "Note items moved",
      type: "success",
    });
    expect(wrapper.emitted("completed")).toEqual([
      [
        false,
      ],
    ]);
  });
  it("leaves cancelled post-actions to session navigation without a toast", {
    tags: [
      "auth",
    ],
  }, async () => {
    moveMock.mockResolvedValue({
      ok: false,
      error: {
        cancelled: true,
        code: 0,
        message: null,
      },
    });
    const wrapper = await mountSuspended(SpaceNotesCreationPostAction, {
      props: {
        data: ACTION,
        spaceId: "target-id",
      },
    });
    await flushPromises();
    expect(showToastMock).not.toHaveBeenCalled();
    expect(wrapper.emitted("completed")).toEqual([
      [
        true,
      ],
    ]);
    wrapper.unmount();
  });
});
