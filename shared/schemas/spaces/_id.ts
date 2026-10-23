import z from "zod";

const SpaceIdSchema = z.uuid({
  error: "Space's id must be uuid v4 string",
  version: "v4",
});
export default SpaceIdSchema;
