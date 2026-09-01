import { describe, expect, it } from "vitest";

import WorkspacesValidator from "~~/shared/validators/workspaces/index.js";

const WORKSPACE_ID = "0b9287fc-6fab-4d05-a30d-259fc7b7e98d";
const OTHER_ID = "3fa85f64-5717-4562-b3fc-2c963f66afa6";

describe("WorkspacesValidator.toUpdate", () => {
  it("returns validated data for correct workspace to update", () => {
    const toUpdate = {
      name: "Updated name",
    };

    expect(WorkspacesValidator.toUpdate(WORKSPACE_ID, toUpdate)).toStrictEqual({
      data: toUpdate,
    });
  });

  it("allows updating all updatable fields", () => {
    const toUpdate = {
      afterId: null,
      description: "Updated description",
      name: "Updated name",
      progressBar: true,
      updatedAt: "2026-09-01T00:00:00.000Z",
    };

    expect(WorkspacesValidator.toUpdate(WORKSPACE_ID, toUpdate)).toStrictEqual({
      data: toUpdate,
    });
  });

  it("returns first schema issue message for invalid data", () => {
    expect(
      WorkspacesValidator.toUpdate(WORKSPACE_ID, {
        progressBar: "yes",
      }),
    ).toStrictEqual({
      error: expect.any(String),
    });
  });

  it("returns error for unknown fields (strict schema)", () => {
    expect(
      WorkspacesValidator.toUpdate(WORKSPACE_ID, {
        unknown: "field",
      }),
    ).toStrictEqual({
      error: expect.any(String),
    });
  });

  it("returns error for empty update data", () => {
    expect(WorkspacesValidator.toUpdate(WORKSPACE_ID, {})).toStrictEqual({
      error: "No data to update",
    });
  });

  it("returns error when afterId equals workspaceId itself", () => {
    expect(
      WorkspacesValidator.toUpdate(WORKSPACE_ID, {
        afterId: WORKSPACE_ID,
      }),
    ).toStrictEqual({
      error: "Workspace's after id can't be same as workspaceId itself",
    });
  });

  it("allows afterId different from workspaceId", () => {
    expect(
      WorkspacesValidator.toUpdate(WORKSPACE_ID, {
        afterId: OTHER_ID,
      }),
    ).toStrictEqual({
      data: {
        afterId: OTHER_ID,
      },
    });
  });
});
