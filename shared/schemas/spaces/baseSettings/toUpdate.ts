import SpaceBaseSettingsSchema from "./_.js";

/**
 * Base settings accepted by the general space update endpoint.
 *
 * @description Deletion protection has a dedicated password-aware endpoint
 * and is intentionally excluded from this schema.
 */
const SpaceBaseSettingsToUpdateSchema = SpaceBaseSettingsSchema.pick({
  pinned: true,
}).partial();
export default SpaceBaseSettingsToUpdateSchema;
