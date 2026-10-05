import WorkspaceBaseSchema from "./_.js";

const WorkspaceToUpdateSchema = WorkspaceBaseSchema.omit({
  baseSettings: true,
  createdAt: true,
  id: true,
  type: true,
  userId: true,
}).partial();
export default WorkspaceToUpdateSchema;
