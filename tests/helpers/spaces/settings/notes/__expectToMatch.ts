import { expect } from "vitest";

import type { NotesSettings } from "~~/shared/types/spaces/settings/notes.js";

/**
 * Check that notes space settings match expected settings
 *
 * `received` can be either a settings row from database
 * (with the service `spaceId` column) or `settings` from an API response.
 *
 * @param expected - expected notes space settings
 * @param received - settings row from database or settings from an API response
 */
export default function (
  expected: NotesSettings,
  received: Pick<
    NotesSettings,
    | "defaultExpanded"
    | "deleteNoteValuesWithoutConfirm"
    | "deleteNotesWithoutConfirm"
    | "progressBar"
  > | null,
) {
  expect(received).not.toBeNull();
  expect(received?.defaultExpanded).toBe(expected.defaultExpanded);
  expect(received?.deleteNoteValuesWithoutConfirm).toBe(
    expected.deleteNoteValuesWithoutConfirm,
  );
  expect(received?.deleteNotesWithoutConfirm).toBe(
    expected.deleteNotesWithoutConfirm,
  );
  expect(received?.progressBar).toBe(expected.progressBar);
}
