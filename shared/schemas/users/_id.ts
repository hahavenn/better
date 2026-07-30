import z from "zod";

const UserIdSchema = z.uuid({ 
  version: "v4", 
  error: "User's id must be uuid v4 string" 
})
export default UserIdSchema