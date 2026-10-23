import SpaceNotesSettingsSchema from "../settings/notes/_.ts";

/**
 * Update schema of `notes` space settings.
 *
 * @description
 * The map holds settings-only schemas: base space fields are validated
 * by the shared `toUpdate` schema
 */
const SpacesNotesSettingsToUpdateSchema = SpaceNotesSettingsSchema.partial();
export default SpacesNotesSettingsToUpdateSchema;
