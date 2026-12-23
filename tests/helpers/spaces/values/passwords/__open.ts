import { randomUUID } from "node:crypto";

import type { PasswordResult } from "~~/shared/apiResponses/spaces/values/passwords/index.js";
import type {
  PasswordCommandPayloads,
  PasswordVaultAccess,
  PasswordVaultProtection,
} from "~~/shared/types/spaces/values/passwords/index.js";

import { passwordUrl } from "~~/shared/constants/spaces/values/passwords/endpoints.js";

import api from "~~/tests/helpers/api/index.js";

/**
 * Bind valid fixture commands to a snapshot and advance it on success.
 *
 * @param Cookie - Owner session
 * @param id - Vault ID
 * @param dek - Base64 client key for a master-protected fixture
 * @return Metadata, request access and typed operations
 */
export default async function (
  Cookie: string,
  id: string,
  dek: string | null = null,
) {
  const headers = {
    Cookie,
  };
  const response = await api.fetch(passwordUrl(id, "protection"), {
    headers,
  });

  if (!response.ok) {
    throw new Error("Cannot open password fixture");
  }

  const metadata: PasswordVaultProtection = await response.json();
  const { mode, contentRevision, generation, wrappingRevision } = metadata;
  const access: PasswordVaultAccess = {
    mode,
    contentRevision,
    generation,
    wrappingRevision,
    dek,
  };

  /**
   * Submit a valid command and track the returned revisions.
   *
   * @template K - Password command name
   * @param action - Endpoint operation
   * @param body - Validated payload
   * @return Server receipt
   */
  async function send<K extends keyof PasswordCommandPayloads>(
    action: K,
    body: PasswordCommandPayloads[K],
  ) {
    const entryId = "entry" in body ? body.entry.id : "";
    const result = await api.fetch(passwordUrl(id, action, entryId), {
      method: action === "update" ? "PATCH" : "POST",
      headers,
      body: JSON.stringify(body),
    });

    if (!result.ok) {
      throw new Error(`${action}: ${result.status} ${result.statusMessage}`);
    }

    const data: PasswordResult = await result.json();

    access.contentRevision = data.summary.contentRevision;
    access.wrappingRevision = data.summary.wrappingRevision;
    access.generation = data.summary.generation;
    access.mode = data.summary.mode;

    return data;
  }

  return {
    id,
    metadata,
    access,
    send,
    operation: () => ({
      access: {
        ...access,
      },
      operationId: randomUUID(),
    }),
    read: (projection: "list" | "full" = "full") =>
      send("page", {
        access,
        projection,
        cursor: null,
        ids: null,
        ascending: false,
      }),
  };
}
