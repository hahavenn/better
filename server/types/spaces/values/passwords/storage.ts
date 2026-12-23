import type PasswordsRepository from "~~/server/repositories/spaces/values/passwords/index.js";

type TransactionCallback = Parameters<
  typeof PasswordsRepository.transaction
>[2];
type GetVault = Parameters<TransactionCallback>[0];

/**
 * Operations available for one locked vault during a repository transaction.
 *
 * @description
 * Infer the operations from the public callback so services stay independent
 * of the repository's internal query helpers.
 */
export type PasswordStorage = ReturnType<GetVault>["store"];
