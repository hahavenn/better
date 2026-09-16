import type { NotesCreateResponse } from "~~/shared/apiResponses/workspaces/values/notes/create.js";
import type { NoteDataToCreate } from "~~/shared/types/workspaces/values/notes/index.js";

import { NOTES_ENDPOINTS } from "~~/shared/constants/workspaces/values/notes/endpoints.js";

import ApiHelper from "~~/tests/helpers/api/index.js";

import __getByIdFromDb from "./__getByIdFromDb.js";

/**
 * Create a single note in the given workspace
 *
 * If `noteData.name` is not provided, a unique name is generated via `ApiHelper.generate()`.
 * After creation, the note is fetched from the database by id from the response.
 *
 * @param workspaceId id of workspace to create note in
 * @param noteData note data to create (name defaults to a generated unique string)
 * @param Cookie auth cookies for authenticated request
 *
 * @returns `{ status, statusText, data }` where `data` is the created note from the database
 */
export default async function (
  workspaceId: Parameters<typeof NOTES_ENDPOINTS.CREATE>[0],
  noteData: Partial<Omit<NoteDataToCreate, "workspaceId">> & {
    workspaceId: NoteDataToCreate["workspaceId"];
  },
  Cookie: string,
) {
  const data: NoteDataToCreate = {
    afterId: null,
    canBeComplete: false,
    createdAt: null,
    id: null,
    name: ApiHelper.generate(),
    updatedAt: null,
    values: [],
    ...noteData,
    workspaceId,
  };

  const response = await ApiHelper.fetch(NOTES_ENDPOINTS.CREATE(workspaceId), {
    body: JSON.stringify([
      data,
    ]),
    headers: {
      Cookie,
    },
    method: "POST",
  });

  if (!response.ok) {
    throw new Error(response.statusText);
  }

  const body: NotesCreateResponse = await response.json();

  const createdNote = body.success[0];
  if (!createdNote) {
    throw new Error("Note not created");
  }

  return {
    data: await __getByIdFromDb(createdNote.id),
    status: response.status,
    statusText: response.statusText,
  };
}
