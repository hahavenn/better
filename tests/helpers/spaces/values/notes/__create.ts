import type { NotesCreateResponse } from "~~/shared/apiResponses/spaces/values/notes/create.js";
import type { NoteDataToCreate } from "~~/shared/types/spaces/values/notes/index.js";

import { NOTES_ENDPOINTS } from "~~/shared/constants/spaces/values/notes/endpoints.js";

import ApiHelper from "~~/tests/helpers/api/index.js";

import __getByIdFromDb from "./__getByIdFromDb.js";

/**
 * Create a single note in the given space
 *
 * If `noteData.name` is not provided, a unique name is generated via `ApiHelper.generate()`.
 * After creation, the note is fetched from the database by id from the response.
 *
 * @param spaceId id of space to create note in
 * @param noteData note data to create (name defaults to a generated unique string)
 * @param Cookie auth cookies for authenticated request
 *
 * @returns `{ status, statusMessage, data }` where `data` is the created note from the database
 */
export default async function (
  spaceId: Parameters<typeof NOTES_ENDPOINTS.CREATE>[0],
  noteData: Partial<Omit<NoteDataToCreate, "spaceId">> & {
    spaceId: NoteDataToCreate["spaceId"];
  },
  Cookie: string,
) {
  const data: NoteDataToCreate = {
    afterId: null,
    canBeComplete: false,
    palette: null,
    createdAt: null,
    id: null,
    name: ApiHelper.generate(),
    updatedAt: null,
    items: [],
    ...noteData,
    spaceId,
  };

  const response = await ApiHelper.fetch(NOTES_ENDPOINTS.CREATE(spaceId), {
    body: JSON.stringify([
      data,
    ]),
    headers: {
      Cookie,
    },
    method: "POST",
  });

  if (!response.ok) {
    throw new Error(response.statusMessage ?? `HTTP ${response.status}`);
  }

  const body: NotesCreateResponse = await response.json();

  const createdNote = body.success[0];
  if (!createdNote) {
    throw new Error("Note not created");
  }

  return {
    data: await __getByIdFromDb(createdNote.id),
    status: response.status,
    statusMessage: response.statusMessage,
  };
}
