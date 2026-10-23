import type { SpaceBase } from "~~/shared/types/spaces/core.js";
import type { NoteBase } from "~~/shared/types/spaces/values/notes/index.js";
import type { NoteValueBase } from "~~/shared/types/spaces/values/notes/values/notesValues.js";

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
      action: "moveNoteValue";
      noteId: NoteBase["id"];
      noteValueId: NoteValueBase["id"];
      sourceSpaceId: SpaceBase["id"];
    };
