import type { SpaceBase } from "~~/shared/types/spaces/core.js";
import type { NoteBase } from "~~/shared/types/spaces/values/notes/index.js";
import type { NoteItemBase } from "~~/shared/types/spaces/values/notes/items/noteItems.js";

export type NotesCreationPostAction =
  | {
      action: "moveNote";
      noteId: NoteBase["id"];
      sourceSpaceId: SpaceBase["id"];
    }
  | {
      action: "moveNotes";
      noteIds: NoteBase["id"][];
      sourceSpaceId: SpaceBase["id"];
    }
  | {
      action: "moveNoteItem";
      noteId: NoteBase["id"];
      noteItemId: NoteItemBase["id"];
      sourceSpaceId: SpaceBase["id"];
    }
  | {
      action: "moveNoteItems";
      noteId: NoteBase["id"];
      noteItemIds: NoteItemBase["id"][];
      sourceSpaceId: SpaceBase["id"];
    };
