import WorkspaceBaseSchema from "./_.js";

const WorkspaceToUpdateSchema = WorkspaceBaseSchema
  .omit({
    id: true,
    userId: true,
    createdAt: true,
    type: true
  })
  .partial()
export default WorkspaceToUpdateSchema