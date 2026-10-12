import UserSettingsSchema from "./settings.js";

const UserSettingsUpdateSchema = UserSettingsSchema.partial().refine(
  (data) => Object.keys(data).length > 0,
  "At least one setting must be provided",
);
export default UserSettingsUpdateSchema;
