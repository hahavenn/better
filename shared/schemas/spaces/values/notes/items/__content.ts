import z from "zod";

import getItemType from "~~/shared/helpers/files/getItemType.js";

import FileIdSchema from "~~/shared/schemas/files/_id.js";
import FileMetadataSchema from "~~/shared/schemas/files/metadata.js";

const TextContentSchema = z.strictObject({
  file: z.null(),
  type: z.literal("text"),
  fileId: z.null(),
});
const FileContentSchema = z
  .strictObject({
    file: FileMetadataSchema,
    type: z.enum([
      "image",
      "video",
      "audio",
      "pdf",
      "file",
    ]),
    fileId: FileIdSchema,
  })
  .refine(
    (item) =>
      item.file.id === item.fileId && getItemType(item.file.mime) === item.type,
  );

const NoteItemContentSchema = z.discriminatedUnion("type", [
  TextContentSchema,
  FileContentSchema,
]);
export default NoteItemContentSchema;
