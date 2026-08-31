import { beforeAll, describe, it } from "vitest";

import type { NotesCreateResponse } from "~~/shared/apiResponses/notes/create.js";
import type { NotesValuesCreateResponse } from "~~/shared/apiResponses/notesValues/create.js";
import type {
  NoteValueBase,
  NoteValueDataToUpdate,
} from "~~/shared/types/notesValues.js";

import { NOTES_ENDPOINTS } from "~~/shared/constants/notes.js";
import { NOTES_VALUES_ENDPOINTS } from "~~/shared/constants/notesValues.js";

import ApiHelper from "../../../../helpers/api/index.js";
import NotesHelper from "../../../../helpers/notes/index.js";
import NotesValuesHelper from "../../../../helpers/notesValues/index.js";
import UsersHelper from "../../../../helpers/users/index.js";
import WorkspacesHelper from "../../../../helpers/workspaces/index.js";

describe(
  NOTES_VALUES_ENDPOINTS.PATCH(":workspaceId", ":noteId", ":noteValueId"),
  () => {
    let Cookie: Awaited<ReturnType<typeof UsersHelper.register>>["Cookie"];
    let userId: Awaited<ReturnType<typeof UsersHelper.register>>["user"]["id"];

    beforeAll(async () => {
      const { Cookie: c, user } = await UsersHelper.register({
        password: ApiHelper.generate(),
        username: ApiHelper.generate(),
      });

      Cookie = c;
      userId = user.id;
    });

    async function createWorkspace() {
      const { data } = await WorkspacesHelper.create(
        [
          WorkspacesHelper.createBaseData(userId),
        ],
        Cookie,
      );

      const workspaceId = data.success[0]?.id;
      if (!workspaceId) {
        throw new Error("Workspace not created");
      }

      return workspaceId;
    }

    async function createNote(workspaceId: string) {
      const noteToCreate = NotesHelper.createBaseData(workspaceId, {
        name: ApiHelper.generate(),
      });

      const response = await ApiHelper.fetch(
        NOTES_ENDPOINTS.CREATE(workspaceId),
        {
          body: JSON.stringify([
            noteToCreate,
          ]),
          headers: {
            Cookie,
          },
          method: "POST",
        },
      );
      if (!response.ok) {
        throw new Error(response.statusText);
      }

      const body: NotesCreateResponse = await response.json();
      const createdNote = body.success[0];
      if (!createdNote) {
        throw new Error("Note not created");
      }

      return createdNote.id;
    }

    async function createNoteValue(
      workspaceId: string,
      noteId: string,
      overrides?: Parameters<typeof NotesValuesHelper.createBaseData>[1],
    ) {
      const noteValueToCreate = {
        ...NotesValuesHelper.createBaseData(noteId, overrides),
        value: ApiHelper.generate(),
      };

      const response = await ApiHelper.fetch(
        NOTES_VALUES_ENDPOINTS.CREATE(workspaceId, noteId),
        {
          body: JSON.stringify([
            noteValueToCreate,
          ]),
          headers: {
            Cookie,
          },
          method: "POST",
        },
      );
      if (!response.ok) {
        throw new Error(response.statusText);
      }

      const body: NotesValuesCreateResponse = await response.json();
      const createdNoteValue = body.success[0];
      if (!createdNoteValue) {
        throw new Error("Note value not created");
      }

      return createdNoteValue.id;
    }

    async function createWorkspaceWithNoteValue(
      overrides?: Parameters<typeof NotesValuesHelper.createBaseData>[1],
    ) {
      const workspaceId = await createWorkspace();
      const noteId = await createNote(workspaceId);
      const noteValueId = await createNoteValue(workspaceId, noteId, overrides);

      return {
        noteId,
        noteValueId,
        workspaceId,
      };
    }

    function patchNoteValue(
      workspaceId: string,
      noteId: string,
      noteValueId: string,
      data: unknown,
    ) {
      return ApiHelper.fetch(
        NOTES_VALUES_ENDPOINTS.PATCH(workspaceId, noteId, noteValueId),
        {
          body: JSON.stringify(data),
          headers: {
            Cookie,
          },
          method: "PATCH",
        },
      );
    }

    it("should update note value", async ({ expect }) => {
      const valueAfter: NoteValueBase["value"] = ApiHelper.generate();

      const { noteId, noteValueId, workspaceId } =
        await createWorkspaceWithNoteValue();
      const noteValueBefore =
        await NotesValuesHelper.getByIdFromDb(noteValueId);

      const response = await patchNoteValue(workspaceId, noteId, noteValueId, {
        value: valueAfter,
      });

      expect(response.status).toBe(204);

      const noteValueAfter = await NotesValuesHelper.getByIdFromDb(noteValueId);

      expect(noteValueAfter.canBeComplete).toBe(noteValueBefore.canBeComplete);
      expect(noteValueAfter.complete).toBe(noteValueBefore.complete);
      expect(noteValueAfter.id).toBe(noteValueBefore.id);
      expect(noteValueAfter.noteId).toBe(noteValueBefore.noteId);
      expect(noteValueAfter.type).toBe(noteValueBefore.type);
      expect(noteValueAfter.value).toBe(valueAfter);
    });

    it("should update note value canBeComplete", async ({ expect }) => {
      const { noteId, noteValueId, workspaceId } =
        await createWorkspaceWithNoteValue();
      const noteValueBefore =
        await NotesValuesHelper.getByIdFromDb(noteValueId);

      const response = await patchNoteValue(workspaceId, noteId, noteValueId, {
        canBeComplete: true,
      });

      expect(response.status).toBe(204);

      const noteValueAfter = await NotesValuesHelper.getByIdFromDb(noteValueId);

      expect(noteValueAfter.canBeComplete).toBe(true);
      expect(noteValueAfter.complete).toBe(noteValueBefore.complete);
      expect(noteValueAfter.id).toBe(noteValueBefore.id);
      expect(noteValueAfter.noteId).toBe(noteValueBefore.noteId);
      expect(noteValueAfter.type).toBe(noteValueBefore.type);
      expect(noteValueAfter.value).toBe(noteValueBefore.value);
    });

    it("should update note value complete", async ({ expect }) => {
      const { noteId, noteValueId, workspaceId } =
        await createWorkspaceWithNoteValue({
          canBeComplete: true,
        });
      const noteValueBefore =
        await NotesValuesHelper.getByIdFromDb(noteValueId);

      const response = await patchNoteValue(workspaceId, noteId, noteValueId, {
        complete: true,
      });

      expect(response.status).toBe(204);

      const noteValueAfter = await NotesValuesHelper.getByIdFromDb(noteValueId);

      expect(noteValueAfter.canBeComplete).toBe(noteValueBefore.canBeComplete);
      expect(noteValueAfter.complete).toBe(true);
      expect(noteValueAfter.id).toBe(noteValueBefore.id);
      expect(noteValueAfter.noteId).toBe(noteValueBefore.noteId);
      expect(noteValueAfter.type).toBe(noteValueBefore.type);
      expect(noteValueAfter.value).toBe(noteValueBefore.value);
    });

    it("should update note value with all allowed properties", async ({
      expect,
    }) => {
      const { noteId, noteValueId, workspaceId } =
        await createWorkspaceWithNoteValue();
      const noteValueBefore =
        await NotesValuesHelper.getByIdFromDb(noteValueId);

      const toUpdate: NoteValueDataToUpdate = {
        canBeComplete: true,
        complete: true,
        value: ApiHelper.generate(),
      };

      const response = await patchNoteValue(
        workspaceId,
        noteId,
        noteValueId,
        toUpdate,
      );

      expect(response.status).toBe(204);

      const noteValueAfter = await NotesValuesHelper.getByIdFromDb(noteValueId);

      expect(noteValueAfter.canBeComplete).toBe(toUpdate.canBeComplete);
      expect(noteValueAfter.complete).toBe(toUpdate.complete);
      expect(noteValueAfter.id).toBe(noteValueBefore.id);
      expect(noteValueAfter.noteId).toBe(noteValueBefore.noteId);
      expect(noteValueAfter.type).toBe(noteValueBefore.type);
      expect(noteValueAfter.value).toBe(toUpdate.value);
    });

    it("should fail with complete: true when canBeComplete: false", async ({
      expect,
    }) => {
      const { noteId, noteValueId, workspaceId } =
        await createWorkspaceWithNoteValue();
      const noteValueBefore =
        await NotesValuesHelper.getByIdFromDb(noteValueId);

      const response = await patchNoteValue(workspaceId, noteId, noteValueId, {
        complete: true,
      });

      expect(response.status).toBe(400);
      expect(response.statusText).toBe(
        "Note value 'complete' can't be true when 'canBeComplete' is false",
      );

      const noteValueAfter = await NotesValuesHelper.getByIdFromDb(noteValueId);

      expect(noteValueAfter.canBeComplete).toBe(noteValueBefore.canBeComplete);
      expect(noteValueAfter.complete).toBe(noteValueBefore.complete);
      expect(noteValueAfter.id).toBe(noteValueBefore.id);
      expect(noteValueAfter.noteId).toBe(noteValueBefore.noteId);
      expect(noteValueAfter.type).toBe(noteValueBefore.type);
      expect(noteValueAfter.value).toBe(noteValueBefore.value);
    });

    it("should fail with empty body", async ({ expect }) => {
      const { noteId, noteValueId, workspaceId } =
        await createWorkspaceWithNoteValue();
      const noteValueBefore =
        await NotesValuesHelper.getByIdFromDb(noteValueId);

      const response = await patchNoteValue(
        workspaceId,
        noteId,
        noteValueId,
        {},
      );

      expect(response.status).toBe(400);
      expect(response.statusText).toBe("No data to update");

      const noteValueAfter = await NotesValuesHelper.getByIdFromDb(noteValueId);

      expect(noteValueAfter.canBeComplete).toBe(noteValueBefore.canBeComplete);
      expect(noteValueAfter.complete).toBe(noteValueBefore.complete);
      expect(noteValueAfter.id).toBe(noteValueBefore.id);
      expect(noteValueAfter.noteId).toBe(noteValueBefore.noteId);
      expect(noteValueAfter.type).toBe(noteValueBefore.type);
      expect(noteValueAfter.value).toBe(noteValueBefore.value);
    });

    it("should fail without body", async ({ expect }) => {
      const { noteId, noteValueId, workspaceId } =
        await createWorkspaceWithNoteValue();
      const noteValueBefore =
        await NotesValuesHelper.getByIdFromDb(noteValueId);

      const response = await ApiHelper.fetch(
        NOTES_VALUES_ENDPOINTS.PATCH(workspaceId, noteId, noteValueId),
        {
          headers: {
            Cookie,
          },
          method: "PATCH",
        },
      );

      expect(response.status).toBe(400);
      expect(response.statusText).toBe(
        "Invalid input: expected object, received undefined",
      );

      const noteValueAfter = await NotesValuesHelper.getByIdFromDb(noteValueId);

      expect(noteValueAfter.canBeComplete).toBe(noteValueBefore.canBeComplete);
      expect(noteValueAfter.complete).toBe(noteValueBefore.complete);
      expect(noteValueAfter.id).toBe(noteValueBefore.id);
      expect(noteValueAfter.noteId).toBe(noteValueBefore.noteId);
      expect(noteValueAfter.type).toBe(noteValueBefore.type);
      expect(noteValueAfter.value).toBe(noteValueBefore.value);
    });

    it("should fail with non-boolean canBeComplete", async ({ expect }) => {
      const { noteId, noteValueId, workspaceId } =
        await createWorkspaceWithNoteValue();
      const noteValueBefore =
        await NotesValuesHelper.getByIdFromDb(noteValueId);

      const response = await patchNoteValue(workspaceId, noteId, noteValueId, {
        canBeComplete: "_incorrect",
      });

      expect(response.status).toBe(400);
      expect(response.statusText).toBe(
        "Note value 'canBeComplete' must be boolean",
      );

      const noteValueAfter = await NotesValuesHelper.getByIdFromDb(noteValueId);

      expect(noteValueAfter.canBeComplete).toBe(noteValueBefore.canBeComplete);
      expect(noteValueAfter.complete).toBe(noteValueBefore.complete);
      expect(noteValueAfter.id).toBe(noteValueBefore.id);
      expect(noteValueAfter.noteId).toBe(noteValueBefore.noteId);
      expect(noteValueAfter.type).toBe(noteValueBefore.type);
      expect(noteValueAfter.value).toBe(noteValueBefore.value);
    });

    it("should fail with non-boolean complete", async ({ expect }) => {
      const { noteId, noteValueId, workspaceId } =
        await createWorkspaceWithNoteValue();
      const noteValueBefore =
        await NotesValuesHelper.getByIdFromDb(noteValueId);

      const response = await patchNoteValue(workspaceId, noteId, noteValueId, {
        complete: "_incorrect",
      });

      expect(response.status).toBe(400);
      expect(response.statusText).toBe("Note value 'complete' must be boolean");

      const noteValueAfter = await NotesValuesHelper.getByIdFromDb(noteValueId);

      expect(noteValueAfter.canBeComplete).toBe(noteValueBefore.canBeComplete);
      expect(noteValueAfter.complete).toBe(noteValueBefore.complete);
      expect(noteValueAfter.id).toBe(noteValueBefore.id);
      expect(noteValueAfter.noteId).toBe(noteValueBefore.noteId);
      expect(noteValueAfter.type).toBe(noteValueBefore.type);
      expect(noteValueAfter.value).toBe(noteValueBefore.value);
    });

    it("should fail with non-string value", async ({ expect }) => {
      const { noteId, noteValueId, workspaceId } =
        await createWorkspaceWithNoteValue();
      const noteValueBefore =
        await NotesValuesHelper.getByIdFromDb(noteValueId);

      const response = await patchNoteValue(workspaceId, noteId, noteValueId, {
        value: 123,
      });

      expect(response.status).toBe(400);
      expect(response.statusText).toBe("Note 'value' must be string");

      const noteValueAfter = await NotesValuesHelper.getByIdFromDb(noteValueId);

      expect(noteValueAfter.canBeComplete).toBe(noteValueBefore.canBeComplete);
      expect(noteValueAfter.complete).toBe(noteValueBefore.complete);
      expect(noteValueAfter.id).toBe(noteValueBefore.id);
      expect(noteValueAfter.noteId).toBe(noteValueBefore.noteId);
      expect(noteValueAfter.type).toBe(noteValueBefore.type);
      expect(noteValueAfter.value).toBe(noteValueBefore.value);
    });

    it("should fail with unexpected property", async ({ expect }) => {
      const { noteId, noteValueId, workspaceId } =
        await createWorkspaceWithNoteValue();
      const noteValueBefore =
        await NotesValuesHelper.getByIdFromDb(noteValueId);

      const response = await patchNoteValue(workspaceId, noteId, noteValueId, {
        unknownProperty: "unknown",
      });

      expect(response.status).toBe(400);
      expect(response.statusText).toBe('Unrecognized key: "unknownProperty"');

      const noteValueAfter = await NotesValuesHelper.getByIdFromDb(noteValueId);

      expect(noteValueAfter.canBeComplete).toBe(noteValueBefore.canBeComplete);
      expect(noteValueAfter.complete).toBe(noteValueBefore.complete);
      expect(noteValueAfter.id).toBe(noteValueBefore.id);
      expect(noteValueAfter.noteId).toBe(noteValueBefore.noteId);
      expect(noteValueAfter.type).toBe(noteValueBefore.type);
      expect(noteValueAfter.value).toBe(noteValueBefore.value);
    });

    it("should fail with forbidden id property", async ({ expect }) => {
      const { noteId, noteValueId, workspaceId } =
        await createWorkspaceWithNoteValue();
      const noteValueBefore =
        await NotesValuesHelper.getByIdFromDb(noteValueId);

      const response = await patchNoteValue(workspaceId, noteId, noteValueId, {
        id: "ec300de8-1cd5-4607-8a7b-6bf598f0fb61",
      });

      expect(response.status).toBe(400);
      expect(response.statusText).toBe('Unrecognized key: "id"');

      const noteValueAfter = await NotesValuesHelper.getByIdFromDb(noteValueId);

      expect(noteValueAfter.canBeComplete).toBe(noteValueBefore.canBeComplete);
      expect(noteValueAfter.complete).toBe(noteValueBefore.complete);
      expect(noteValueAfter.id).toBe(noteValueBefore.id);
      expect(noteValueAfter.noteId).toBe(noteValueBefore.noteId);
      expect(noteValueAfter.type).toBe(noteValueBefore.type);
      expect(noteValueAfter.value).toBe(noteValueBefore.value);
    });

    it("should fail with forbidden noteId property", async ({ expect }) => {
      const { noteId, noteValueId, workspaceId } =
        await createWorkspaceWithNoteValue();
      const noteValueBefore =
        await NotesValuesHelper.getByIdFromDb(noteValueId);

      const response = await patchNoteValue(workspaceId, noteId, noteValueId, {
        noteId,
      });

      expect(response.status).toBe(400);
      expect(response.statusText).toBe('Unrecognized key: "noteId"');

      const noteValueAfter = await NotesValuesHelper.getByIdFromDb(noteValueId);

      expect(noteValueAfter.canBeComplete).toBe(noteValueBefore.canBeComplete);
      expect(noteValueAfter.complete).toBe(noteValueBefore.complete);
      expect(noteValueAfter.id).toBe(noteValueBefore.id);
      expect(noteValueAfter.noteId).toBe(noteValueBefore.noteId);
      expect(noteValueAfter.type).toBe(noteValueBefore.type);
      expect(noteValueAfter.value).toBe(noteValueBefore.value);
    });

    it("should fail without auth", async ({ expect }) => {
      const { noteId, noteValueId, workspaceId } =
        await createWorkspaceWithNoteValue();
      const noteValueBefore =
        await NotesValuesHelper.getByIdFromDb(noteValueId);

      const response = await ApiHelper.fetch(
        NOTES_VALUES_ENDPOINTS.PATCH(workspaceId, noteId, noteValueId),
        {
          body: JSON.stringify({
            value: ApiHelper.generate(),
          }),
          method: "PATCH",
        },
      );

      expect(response.status).toBe(401);
      expect(response.statusText).toBe("Unauthorized");

      const noteValueAfter = await NotesValuesHelper.getByIdFromDb(noteValueId);

      expect(noteValueAfter.canBeComplete).toBe(noteValueBefore.canBeComplete);
      expect(noteValueAfter.complete).toBe(noteValueBefore.complete);
      expect(noteValueAfter.id).toBe(noteValueBefore.id);
      expect(noteValueAfter.noteId).toBe(noteValueBefore.noteId);
      expect(noteValueAfter.type).toBe(noteValueBefore.type);
      expect(noteValueAfter.value).toBe(noteValueBefore.value);
    });

    it("should fail with invalid workspace id", async ({ expect }) => {
      const { noteId, noteValueId } = await createWorkspaceWithNoteValue();

      const response = await patchNoteValue("invalid_id", noteId, noteValueId, {
        value: ApiHelper.generate(),
      });

      expect(response.status).toBe(400);
      expect(response.statusText).toBe("Workspace's id must be uuid v4 string");
    });

    it("should fail with invalid note id", async ({ expect }) => {
      const { noteValueId, workspaceId } = await createWorkspaceWithNoteValue();

      const response = await patchNoteValue(
        workspaceId,
        "invalid_id",
        noteValueId,
        {
          value: ApiHelper.generate(),
        },
      );

      expect(response.status).toBe(400);
      expect(response.statusText).toBe("Note's 'id' must be uuid v4 string");
    });

    it("should fail with invalid note value id", async ({ expect }) => {
      const { noteId, workspaceId } = await createWorkspaceWithNoteValue();

      const response = await patchNoteValue(workspaceId, noteId, "invalid_id", {
        value: ApiHelper.generate(),
      });

      expect(response.status).toBe(400);
      expect(response.statusText).toBe("Note's 'id' must be uuid v4 string");
    });

    it("should fail when workspace doesn't exist", async ({ expect }) => {
      const { noteId, noteValueId } = await createWorkspaceWithNoteValue();

      const response = await patchNoteValue(
        "ec300de8-1cd5-4607-8a7b-6bf598f0fb61",
        noteId,
        noteValueId,
        {
          value: ApiHelper.generate(),
        },
      );

      expect(response.status).toBe(404);
      expect(response.statusText).toBe("Workspace not found");
    });

    it("should fail when workspace belongs to another user", async ({
      expect,
    }) => {
      const { noteId, noteValueId, workspaceId } =
        await createWorkspaceWithNoteValue();
      const noteValueBefore =
        await NotesValuesHelper.getByIdFromDb(noteValueId);

      const { Cookie: foreignCookie } = await UsersHelper.register({
        password: ApiHelper.generate(),
        username: ApiHelper.generate(),
      });

      const response = await ApiHelper.fetch(
        NOTES_VALUES_ENDPOINTS.PATCH(workspaceId, noteId, noteValueId),
        {
          body: JSON.stringify({
            value: ApiHelper.generate(),
          }),
          headers: {
            Cookie: foreignCookie,
          },
          method: "PATCH",
        },
      );

      expect(response.status).toBe(404);
      expect(response.statusText).toBe("Workspace not found");

      const noteValueAfter = await NotesValuesHelper.getByIdFromDb(noteValueId);

      expect(noteValueAfter.canBeComplete).toBe(noteValueBefore.canBeComplete);
      expect(noteValueAfter.complete).toBe(noteValueBefore.complete);
      expect(noteValueAfter.id).toBe(noteValueBefore.id);
      expect(noteValueAfter.noteId).toBe(noteValueBefore.noteId);
      expect(noteValueAfter.type).toBe(noteValueBefore.type);
      expect(noteValueAfter.value).toBe(noteValueBefore.value);
    });

    it("should fail when note belongs to another workspace", async ({
      expect,
    }) => {
      const { noteId, noteValueId } = await createWorkspaceWithNoteValue();
      const anotherWorkspaceId = await createWorkspace();
      const noteValueBefore =
        await NotesValuesHelper.getByIdFromDb(noteValueId);

      const response = await patchNoteValue(
        anotherWorkspaceId,
        noteId,
        noteValueId,
        {
          value: ApiHelper.generate(),
        },
      );

      expect(response.status).toBe(404);
      expect(response.statusText).toBe("Note not found");

      const noteValueAfter = await NotesValuesHelper.getByIdFromDb(noteValueId);

      expect(noteValueAfter.canBeComplete).toBe(noteValueBefore.canBeComplete);
      expect(noteValueAfter.complete).toBe(noteValueBefore.complete);
      expect(noteValueAfter.id).toBe(noteValueBefore.id);
      expect(noteValueAfter.noteId).toBe(noteValueBefore.noteId);
      expect(noteValueAfter.type).toBe(noteValueBefore.type);
      expect(noteValueAfter.value).toBe(noteValueBefore.value);
    });

    it("should fail when note value belongs to another note", async ({
      expect,
    }) => {
      const { noteValueId, workspaceId } = await createWorkspaceWithNoteValue();
      const anotherNoteId = await createNote(workspaceId);
      const noteValueBefore =
        await NotesValuesHelper.getByIdFromDb(noteValueId);

      const response = await patchNoteValue(
        workspaceId,
        anotherNoteId,
        noteValueId,
        {
          value: ApiHelper.generate(),
        },
      );

      expect(response.status).toBe(404);
      expect(response.statusText).toBe("NoteValue not found");

      const noteValueAfter = await NotesValuesHelper.getByIdFromDb(noteValueId);

      expect(noteValueAfter.canBeComplete).toBe(noteValueBefore.canBeComplete);
      expect(noteValueAfter.complete).toBe(noteValueBefore.complete);
      expect(noteValueAfter.id).toBe(noteValueBefore.id);
      expect(noteValueAfter.noteId).toBe(noteValueBefore.noteId);
      expect(noteValueAfter.type).toBe(noteValueBefore.type);
      expect(noteValueAfter.value).toBe(noteValueBefore.value);
    });
  },
);
