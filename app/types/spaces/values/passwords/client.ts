import type createPasswordClient from "~/utils/spaces/passwords/client/index.js";

/**
 * Requests bound to one opening of a password space or file dialog.
 */
export type PasswordVaultClient = ReturnType<typeof createPasswordClient>;
