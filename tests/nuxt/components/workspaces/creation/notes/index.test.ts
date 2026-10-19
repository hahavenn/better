import { mountSuspended } from "@nuxt/test-utils/runtime";
import { flushPromises } from "@vue/test-utils";
import { beforeEach, describe, expect, it, vi } from "vitest";

import WorkspaceNotesCreationPostAction from "~/components/workspaces/creation/notes/index.vue";

const { moveMock, showToastMock } = vi.hoisted(() => ({
  moveMock: vi.fn(),
  showToastMock: vi.fn(),
}));

vi.mock("~/stores/workspaces/values/notes/index.js", () => ({
  default: () => ({
    move: moveMock,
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
});
