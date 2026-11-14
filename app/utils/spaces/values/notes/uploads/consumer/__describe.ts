import type { UploadRecord } from "~/types/uploads.js";
import type { NoteFileUpload } from "~~/shared/types/spaces/values/notes/items/files.js";

import createTarget from "~/utils/spaces/values/notes/uploads/createTarget.js";

import FileUploadSchema from "~~/shared/schemas/files/upload.js";

/**
 * Separate generic upload metadata from the Notes destination response.
 *
 * @param upload - Notes recovery or reservation DTO
 * @return Generic record without note, item or space keys in its envelope
 */
export default function (upload: NoteFileUpload): UploadRecord {
  return {
    ...FileUploadSchema.strip().parse(upload),
    target: createTarget(upload),
  };
}
