import type { NoteFileUpload } from "~~/shared/types/spaces/values/notes/items/files.js";

export type NoteFileUploadsResponse = NoteFileUpload[];
export type NoteFileUploadFinishedResponse = {
  itemId: string;
  noteId: string;
  spaceId: string;
};
