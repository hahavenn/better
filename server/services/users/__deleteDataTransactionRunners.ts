import UserSettingsRepository from "~~/server/repositories/userSettings/index.js";
import WorkspacesRepository from "~~/server/repositories/workspaces/index.js";

/**
 * Transaction-aware cleanup handlers for every user-owned data domain
 *
 * @description New functionality that owns data through `userId` must add its
 * cleanup handler here so account deletion remains complete and atomic.
 */
export default [
  WorkspacesRepository.runDeleteByUserIdTransaction,
  UserSettingsRepository.runDeleteByUserIdTransaction,
];
