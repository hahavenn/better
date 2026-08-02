import z from "zod";

const WorkspaceIdSchema = z.uuid({
  error: "Workspace's id must be uuid v4 string",
  version: "v4",
});
export default WorkspaceIdSchema;
