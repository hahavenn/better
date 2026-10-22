import { mountSuspended } from "@nuxt/test-utils/runtime";
import { flushPromises } from "@vue/test-utils";
import { beforeEach, describe, expect, it, vi } from "vitest";

import WorkspaceNotesCreationPostAction from "~/components/workspaces/creation/notes/index.vue";

const { moveManyMock, moveMock, moveValueMock, showToastMock } = vi.hoisted(
  () => ({
    moveManyMock: vi.fn(),
    moveMock: vi.fn(),
    moveValueMock: vi.fn(),
    showToastMock: vi.fn(),
  }),
);
vi.mock("~/stores/workspaces/values/notes/values/notesValues.js", () => ({
  default: () => ({
    move: moveValueMock,
  }),
}));

vi.mock("~/stores/workspaces/values/notes/index.js", () => ({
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
  sourceWorkspaceId: "source-id",
};

describe("WorkspaceNotesCreationPostAction", () => {
  beforeEach(() => {
    moveMock.mockReset().mockResolvedValue({
      data: {},
      ok: true,
    });
    moveManyMock.mockReset().mockResolvedValue({
      data: [],
      ok: true,
    });
    moveValueMock.mockReset().mockResolvedValue({
      data: {},
      ok: true,
    });
    showToastMock.mockReset();
  });

  it("moves the note and reports completion", async () => {
    const wrapper = await mountSuspended(WorkspaceNotesCreationPostAction, {
      props: {
        data: ACTION,
        workspaceId: "target-id",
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

    const wrapper = await mountSuspended(WorkspaceNotesCreationPostAction, {
      props: {
        data: ACTION,
        workspaceId: "target-id",
      },
    });
    await flushPromises();

    expect(showToastMock).toHaveBeenCalledWith({
      description:
        "Workspace created, but the note could not be moved. The note remains in its original workspace",
      type: "error",
    });
    expect(wrapper.emitted("completed")).toEqual([
      [
        false,
      ],
    ]);
  });

  it("moves a value into a new untitled note", async () => {
    const wrapper = await mountSuspended(WorkspaceNotesCreationPostAction, {
      props: {
        data: {
          action: "moveNoteValue",
          noteId: "note-id",
          noteValueId: "value-id",
          sourceWorkspaceId: "source-id",
        },
        workspaceId: "target-id",
      },
    });
    await flushPromises();

    expect(moveValueMock).toHaveBeenCalledWith(
      "source-id",
      "note-id",
      "value-id",
      {
        targetNoteId: null,
        targetWorkspaceId: "target-id",
      },
      {
        onError: "silent",
      },
    );
    expect(showToastMock).toHaveBeenCalledWith({
      description: "Note value moved",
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

    const wrapper = await mountSuspended(WorkspaceNotesCreationPostAction, {
      props: {
        data: ACTION,
        workspaceId: "target-id",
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
    const wrapper = await mountSuspended(WorkspaceNotesCreationPostAction, {
      props: {
        data: {
          action: "unknown",
        },
        workspaceId: "target-id",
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
    const wrapper = await mountSuspended(WorkspaceNotesCreationPostAction, {
      props: {
        data: {
          action: "moveNotes",
          noteIds: [
            "first-note-id",
            "second-note-id",
          ],
          sourceWorkspaceId: "source-id",
        },
        workspaceId: "target-id",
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
});
