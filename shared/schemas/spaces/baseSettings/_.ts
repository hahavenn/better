import z from "zod";

/**
 * Base space settings, shared by all space types.
 * Stored in `space_base_settings` table
 */
const SpaceBaseSettingsSchema = z.strictObject(
  {
    /**
     * Is space pinned to the top of the spaces list
     */
    pinned: z.boolean("Space pinned must be boolean"),
  },
  {
    error: "Space baseSettings must be an object with pinned boolean",
  },
);
export default SpaceBaseSettingsSchema;
