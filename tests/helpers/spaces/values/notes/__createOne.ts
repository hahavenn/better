import type { NotesCreateResponse } from "~~/shared/apiResponses/spaces/values/notes/create.js";
import type { NoteDataToCreate } from "~~/shared/types/spaces/values/notes/index.js";

import { NOTES_ENDPOINTS } from "~~/shared/constants/spaces/values/notes/endpoints.js";

import ApiHelper from "~~/tests/helpers/api/index.js";

import __createBaseData from "./__createBaseData.js";

/**
 * Create a single note with base data in the given space
 *
 * `name` defaults to a generated unique string
 *
 * @param spaceId id of space to create note in
 * @param Cookie auth cookies for authenticated request
 * @param noteData optional overrides for base note data
 *
 * @returns id of the created note
 */
export default async function (
  spaceId: Parameters<typeof NOTES_ENDPOINTS.CREATE>[0],
  Cookie: string,
  noteData?: Partial<Omit<NoteDataToCreate, "spaceId">>,
) {
  const noteToCreate = __createBaseData(spaceId, {
    name: ApiHelper.generate(),
    ...noteData,
  });

  const response = await ApiHelper.fetch(NOTES_ENDPOINTS.CREATE(spaceId), {
    body: JSON.stringify([
      noteToCreate,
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

  return createdNote.id;
}
