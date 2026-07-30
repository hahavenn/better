import z from "zod";

const WorkspaceIdSchema = z.uuid({ 
  version: "v4", 
  error: "Workspace's id must be uuid v4 string" 
})
export default WorkspaceIdSchema