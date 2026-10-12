import z from "zod";

const UserSettingsSchema = z.strictObject({
  animationsDisabled: z.boolean(),
});
export default UserSettingsSchema;
