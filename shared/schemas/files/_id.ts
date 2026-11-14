import z from "zod";

const FileIdSchema = z.uuid({
  version: "v4",
});
export default FileIdSchema;
