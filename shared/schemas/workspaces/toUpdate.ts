import WorkspaceBaseSchema from "./_.js";

const WorkspaceToUpdateSchema = WorkspaceBaseSchema.omit({
  createdAt: true,
  id: true,
  settings: true,
  type: true,
  userId: true,
}).partial();
export default WorkspaceToUpdateSchema;
