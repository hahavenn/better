import z from "zod";

const UserSettingsSchema = z.strictObject({
  animationsDisabled: z.boolean(),
  infoToastsEnabled: z.boolean(),
  successToastsEnabled: z.boolean(),
});
export default UserSettingsSchema;
