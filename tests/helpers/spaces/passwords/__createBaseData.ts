import { randomUUID } from "node:crypto";

import type { PasswordVaultInitialProtection } from "~~/shared/types/spaces/values/passwords/index.js";

import { SPACE_TYPES } from "~~/shared/constants/spaces/types.js";

import common from "../__createBaseData.js";

/**
 * Build a protected, unnamed password space with a fresh encryption context.
 *
 * @param userId - Account owning the space
 * @param values - Optional client-managed protection
 * @return Valid space creation payload
 */
export default function (
  userId: string,
  values: PasswordVaultInitialProtection = {
    cryptoContextId: randomUUID(),
    mode: "server",
    envelope: null,
    fingerprint: null,
  },
) {
  const data = common(userId);

  return {
    ...data,
    name: null,
    description: null,
    baseSettings: {
      ...data.baseSettings,
      deleteRequiresPassword: true,
    },
    type: SPACE_TYPES.PASSWORDS,
    settings: null,
    values,
  } as const;
}
