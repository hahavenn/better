import { describe, expect, it } from "vitest";

import type { WorkspaceDataToCreate } from "~~/shared/types/workspaces/core.js";

import { WORKSPACE_TYPES } from "~~/shared/constants/workspaces/types.js";
import { NOTES_VALUES_TYPES } from "~~/shared/constants/workspaces/values/notes/values/notesValues.js";

import WorkspacesHelper from "~~/shared/helpers/workspaces/index.js";

const USER_ID = "3fa85f64-5717-4562-b3fc-2c963f66afa6";
const CREATED_AT = "2026-09-01T00:00:00.000Z";

const createWorkspaceToCreate = (name: string): WorkspaceDataToCreate => ({
  baseSettings: {
    pinned: false,
  },
  createdAt: CREATED_AT,
  description: null,
  id: null,
  name,
  settings: {
    defaultExpanded: true,
    deleteNoteValuesWithoutConfirm: false,
    deleteNotesWithoutConfirm: false,
    progressBar: false,
  },
  type: WORKSPACE_TYPES.NOTES,
  updatedAt: CREATED_AT,
  userId: USER_ID,
  values: [
    {
      afterId: null,
      canBeComplete: false,
      createdAt: null,
      id: null,
      name: "Note",
      updatedAt: null,
      values: [
        {
          complete: false,
          createdAt: null,
          id: null,
          noteId: null,
          type: NOTES_VALUES_TYPES.TEXT,
          updatedAt: null,
          value: "Note value",
        },
      ],
      workspaceId: null,
    },
  ],
});

describe("WorkspacesHelper.groupByType", () => {
  it("returns empty object for empty array", () => {
    expect(WorkspacesHelper.groupByType([])).toStrictEqual({});
  });

  it("groups a single workspace under its type", () => {
    const workspace = createWorkspaceToCreate("Workspace");

    expect(
      WorkspacesHelper.groupByType([
        workspace,
      ]),
    ).toStrictEqual({
      [WORKSPACE_TYPES.NOTES]: [
        workspace,
      ],
    });
  });

  it("groups multiple workspaces of the same type into one array preserving order", () => {
    const first = createWorkspaceToCreate("First");
    const second = createWorkspaceToCreate("Second");
    const third = createWorkspaceToCreate("Third");

    expect(
      WorkspacesHelper.groupByType([
        first,
        second,
        third,
      ]),
    ).toStrictEqual({
      [WORKSPACE_TYPES.NOTES]: [
        first,
        second,
        third,
      ],
    });
  });

  it("returns object with keys only for types present in the input", () => {
    const grouped = WorkspacesHelper.groupByType([
      createWorkspaceToCreate("Workspace"),
    ]);

    expect(Object.keys(grouped)).toStrictEqual([
      WORKSPACE_TYPES.NOTES,
    ]);
  });
});
