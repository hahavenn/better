/**
 * Password access checks.
 *
 * @module-tag space/passwords
 */
import { describe, expect, it } from "vitest";

import { SPACES_ENDPOINTS } from "~~/shared/constants/spaces/endpoints.js";
import { passwordUrl } from "~~/shared/constants/spaces/values/passwords/endpoints.js";

import api from "~~/tests/helpers/api/index.js";
import base from "~~/tests/helpers/spaces/passwords/__createBaseData.js";
import fixture from "~~/tests/helpers/spaces/values/passwords/__fixture.js";

describe("Password vault", () => {
  describe("auth", () => {
    it("scopes metadata and creation recovery to the owner and prevents caching", async () => {
      const vault = await fixture();
      const other = await fixture();
      const url = passwordUrl(vault.id, "protection");
      expect((await api.fetch(url, {})).status).toBe(401);
      expect(
        (
          await api.fetch(url, {
            headers: {
              Cookie: other.Cookie,
            },
          })
        ).status,
      ).toBe(404);
      const headers = {
        Cookie: vault.Cookie,
      };
      const response = await api.fetch(url, {
        headers,
      });
      expect(response.headers.get("cache-control")).toContain("no-store");
      expect(vault.metadata).toEqual({
        cryptoContextId: expect.any(String),
        mode: "server",
        envelope: null,
        count: 0,
        generation: 1,
        contentRevision: 1,
        wrappingRevision: 1,
      });
      const body = JSON.stringify({
        cryptoContextId: vault.metadata.cryptoContextId,
      });
      const lookup = passwordUrl("", "resolve");
      expect(
        await (
          await api.fetch(lookup, {
            headers,
            method: "POST",
            body,
          })
        ).json(),
      ).toEqual({
        id: vault.id,
      });
      expect(
        (
          await api.fetch(lookup, {
            headers: {
              Cookie: other.Cookie,
            },
            method: "POST",
            body,
          })
        ).status,
      ).toBe(404);
    });
  });
  describe("combined", () => {
    it("requires deletion protection and refuses space duplication", async () => {
      const vault = await fixture();
      const input = base(vault.user.id);
      const headers = {
        Cookie: vault.Cookie,
      };
      const result = await api.fetch(SPACES_ENDPOINTS.CREATE, {
        method: "POST",
        headers,
        body: JSON.stringify([
          {
            ...input,
            baseSettings: {
              ...input.baseSettings,
              deleteRequiresPassword: false,
            },
          },
        ]),
      });
      expect(result.status).toBe(400);
      expect(
        (
          await api.fetch(SPACES_ENDPOINTS.DUPLICATE(vault.id), {
            method: "POST",
            headers,
          })
        ).status,
      ).toBe(422);
    });
  });
});
