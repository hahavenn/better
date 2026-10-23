import SpaceBaseSchema from "./_.js";

const SpaceToUpdateSchema = SpaceBaseSchema.omit({
  baseSettings: true,
  createdAt: true,
  id: true,
  type: true,
  userId: true,
}).partial();
export default SpaceToUpdateSchema;
