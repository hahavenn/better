import StorageToUpdateSchema from "~~/shared/schemas/storage/toUpdate.js";

/**
 * Validate untrusted input for the complete storage policy mutation.
 *
 * @param value - Request body containing limits, expected revision and password
 * @return Parsed mutation input or schema validation issues
 */
export default (value: unknown) => StorageToUpdateSchema.safeParse(value);
