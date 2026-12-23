import type z from "zod";

import type PasswordEntryFieldsSchema from "~~/shared/schemas/spaces/values/passwords/_.js";
import type PasswordEntryIdentitySchema from "~~/shared/schemas/spaces/values/passwords/_entryIdentity.js";
import type PasswordCommandSchemaMap from "~~/shared/schemas/spaces/values/passwords/commandMap.js";
import type PasswordKeyEnvelopeSchema from "~~/shared/schemas/spaces/values/passwords/keyEnvelope.js";
import type PasswordEntryToImportSchema from "~~/shared/schemas/spaces/values/passwords/toImport.js";
import type PasswordVaultAccessSchema from "~~/shared/schemas/spaces/values/passwords/vaultAccess.js";
import type PasswordVaultInitialProtectionSchema from "~~/shared/schemas/spaces/values/passwords/vaultInitialProtection.js";
import type PasswordVaultSummarySchema from "~~/shared/schemas/spaces/values/passwords/vaultSummary.js";

export type PasswordEntryFields = z.infer<typeof PasswordEntryFieldsSchema>;

export type PasswordEntryIdentity = z.infer<typeof PasswordEntryIdentitySchema>;

export type PasswordEntryToImport = z.infer<typeof PasswordEntryToImportSchema>;

export type PasswordVaultSummary = z.infer<typeof PasswordVaultSummarySchema>;

export type PasswordVaultAccess = z.infer<typeof PasswordVaultAccessSchema>;

export type PasswordKeyEnvelope = z.infer<typeof PasswordKeyEnvelopeSchema>;

export type PasswordVaultInitialProtection = z.infer<
  typeof PasswordVaultInitialProtectionSchema
>;

/**
 * Opening metadata. The envelope is null in server-managed mode.
 */
export type PasswordVaultProtection = PasswordVaultSummary & {
  cryptoContextId: string;
  envelope: PasswordKeyEnvelope | null;
};

/**
 * Entry projection with null for each field omitted by the selected view.
 *
 * @description
 * Empty strings are actual values. Never write a partial projection back as a
 * complete entry.
 */
export type PasswordEntryRow = {
  id: string;

  description: string | null;
  login: string | null;
  password: string | null;

  version: number;

  createdAt: string;
  updatedAt: string;
};

export type PasswordCommandPayloads = {
  [K in keyof typeof PasswordCommandSchemaMap]: z.infer<
    (typeof PasswordCommandSchemaMap)[K]
  >;
};

/**
 * Discriminated pair of a route operation and its validated payload.
 */
export type PasswordCommand = {
  [K in keyof PasswordCommandPayloads]: {
    action: K;
    body: PasswordCommandPayloads[K];
  };
}[keyof PasswordCommandPayloads];
