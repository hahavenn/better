import z from "zod";

/**
 * Base space settings, shared by all space types.
 * Stored in `space_base_settings` table
 */
const SpaceBaseSettingsSchema = z.strictObject(
  {
    /**
     * Whether deleting the space requires the owner's current password
     */
    deleteRequiresPassword: z.boolean(
      "Space deleteRequiresPassword must be boolean",
    ),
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
