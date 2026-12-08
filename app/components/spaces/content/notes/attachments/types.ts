import type { NoteFileReplacement } from "~~/shared/types/spaces/values/notes/items/files.js";
import type { NoteItemBase } from "~~/shared/types/spaces/values/notes/items/noteItems.js";

export type MediaReviewProps = {
  noteId: string;
  spaceId: string;
  files?: File[];
  noteItems?: NoteItemBase[];
  initialItemId?: string | undefined;
  replacement?: NoteFileReplacement | undefined;
};
