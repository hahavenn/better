import { describe, expect, it } from "vitest";

import { WORKSPACE_TYPES } from "~~/shared/constants/workspaces/types.js";
import { NOTES_VALUES_TYPES } from "~~/shared/constants/workspaces/values/notes/values/notesValues.js";

import WorkspacesValidator from "~~/shared/validators/workspaces/index.js";

const USER_ID = "3fa85f64-5717-4562-b3fc-2c963f66afa6";
const CREATED_AT = "2026-09-01T00:00:00.000Z";

const createWorkspaceToCreate = (
  overrides: Partial<Record<string, unknown>> = {},
  noteOverrides: Partial<Record<string, unknown>> = {},
  noteValueOverrides: Partial<Record<string, unknown>> = {},
) => ({
  baseSettings: {
    pinned: false,
  },
  createdAt: CREATED_AT,
  description: null,
  id: null,
  name: "Workspace",
  settings: {
    defaultExpanded: true,
    deleteNoteValuesWithoutConfirm: false,
    deleteNotesWithoutConfirm: false,
    progressBar: false,
  },
  type: WORKSPACE_TYPES.NOTES,
  updatedAt: null,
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
          ...noteValueOverrides,
        },
      ],
      workspaceId: null,
      ...noteOverrides,
    },
  ],
  ...overrides,
});

describe("WorkspacesValidator.toCreate", () => {
  it("returns validated data for correct workspace to create", () => {
    const workspace = createWorkspaceToCreate();

    expect(WorkspacesValidator.toCreate(workspace)).toStrictEqual({
      data: workspace,
    });
  });

  it("returns error for workspace with unknown type", () => {
    const workspace = createWorkspaceToCreate({
      type: "unknown",
    });

    expect(WorkspacesValidator.toCreate(workspace)).toStrictEqual({
      error: "Incorrect workspace type",
    });
  });

  it.each([
    [
      "null",
      null,
    ],
    [
      "undefined",
      undefined,
    ],
    [
      "string",
      "notes workspace",
    ],
    [
      "number",
      5,
    ],
    [
      "boolean",
      true,
    ],
  ])("returns error for %s as workspace", (_name, workspace) => {
    expect(WorkspacesValidator.toCreate(workspace)).toStrictEqual({
      error: "Incorrect workspace type",
    });
  });

  it("returns error when settings is null for a type with settings", () => {
    const workspace = createWorkspaceToCreate({
      settings: null,
    });

    expect(WorkspacesValidator.toCreate(workspace)).toStrictEqual({
      error: expect.any(String),
    });
  });

  it("returns first schema issue message for invalid workspace data", () => {
    const workspace = createWorkspaceToCreate({
      settings: {
        progressBar: "yes",
      },
    });

    expect(WorkspacesValidator.toCreate(workspace)).toStrictEqual({
      error: expect.any(String),
    });
  });

  it("returns error for unknown fields (strict schema)", () => {
    const workspace = createWorkspaceToCreate({
      unknown: "field",
    });

    expect(WorkspacesValidator.toCreate(workspace)).toStrictEqual({
      error: expect.any(String),
    });
  });

  it("returns error when note value 'complete' is true while note's 'canBeComplete' is false", () => {
    const workspace = createWorkspaceToCreate(
      {},
      {},
      {
        complete: true,
      },
    );

    expect(WorkspacesValidator.toCreate(workspace)).toStrictEqual({
      error:
        "Note value 'complete' can't be true when note's 'canBeComplete' is false",
    });
  });

  it("allows note value 'complete' true when note's 'canBeComplete' is true", () => {
    const workspace = createWorkspaceToCreate(
      {},
      {
        canBeComplete: true,
      },
      {
        complete: true,
      },
    );

    expect(WorkspacesValidator.toCreate(workspace)).toStrictEqual({
      data: workspace,
    });
  });

  it("returns error when updatedAt is provided without createdAt", () => {
    const workspace = createWorkspaceToCreate({
      createdAt: null,
      updatedAt: CREATED_AT,
    });

    expect(WorkspacesValidator.toCreate(workspace)).toStrictEqual({
      error: "Cannot specify updatedAt without createdAt",
    });
  });

  it("allows both createdAt and updatedAt to be provided", () => {
    const workspace = createWorkspaceToCreate({
      updatedAt: CREATED_AT,
    });

    expect(WorkspacesValidator.toCreate(workspace)).toStrictEqual({
      data: workspace,
    });
  });
});
