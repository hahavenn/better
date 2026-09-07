import type { NotesCreateResponse } from "~~/shared/apiResponses/workspaces/values/notes/create.js";
import type { NoteDataToCreate } from "~~/shared/types/workspaces/values/notes/index.js";

import { NOTES_ENDPOINTS } from "~~/shared/constants/workspaces/values/notes/endpoints.js";

import ApiHelper from "~~/tests/helpers/api/index.js";

import __createBaseData from "./__createBaseData.js";

/**
 * Create a single note with base data in the given workspace
 *
 * `name` defaults to a generated unique string
 *
 * @param workspaceId id of workspace to create note in
 * @param Cookie auth cookies for authenticated request
 * @param noteData optional overrides for base note data
 *
 * @returns id of the created note
 */
export default async function (
  workspaceId: Parameters<typeof NOTES_ENDPOINTS.CREATE>[0],
  Cookie: string,
  noteData?: Partial<Omit<NoteDataToCreate, "workspaceId">>,
) {
  const noteToCreate = __createBaseData(workspaceId, {
    name: ApiHelper.generate(),
    ...noteData,
  });

  const response = await ApiHelper.fetch(NOTES_ENDPOINTS.CREATE(workspaceId), {
    body: JSON.stringify([
      noteToCreate,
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

  return createdNote.id;
}
