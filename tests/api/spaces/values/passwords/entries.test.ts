/**
 * Password entries checks.
 *
 * @module-tag space/passwords
 */
import { eq } from "drizzle-orm";
import { describe, expect, it } from "vitest";

import { passwordUrl } from "~~/shared/constants/spaces/values/passwords/endpoints.js";

import api from "~~/tests/helpers/api/index.js";
import spaces from "~~/tests/helpers/spaces/index.js";
import fixture from "~~/tests/helpers/spaces/values/passwords/__fixture.js";

import { passwordEntriesTable } from "~~/server/db/schemas/passwordEntries.js";

import db from "~~/server/db/index.js";

const fields = {
  login: "Example User",
  description: "Описание\nLine 2",
  password: "  Synthetic-Secret!  ",
};

describe("Password entries", () => {
  describe("combined", () => {
    it("encrypts all fields, masks lists, rejects stale edits and deletes the new version", async () => {
      const vault = await fixture();
      const body = {
        ...vault.operation(),
        fields,
      };
      const created = await vault.send("create", body);
      expect(created.rows[0]).toMatchObject({
        password: null,
        login: null,
        description: null,
        version: 1,
      });
      expect((await vault.send("create", body)).id).toBe(created.id);
      const stored = await db
        .select()
        .from(passwordEntriesTable)
        .where(eq(passwordEntriesTable.spaceId, vault.id));
      expect(stored).toHaveLength(1);
      for (const value of Object.values(fields)) {
        expect(JSON.stringify(stored)).not.toContain(value.trim());
      }
      const { space } = await spaces.getById(vault.Cookie, vault.id);
      expect(space.values).toEqual({
        ...created.summary,
      });
      expect(space.settings).toBeNull();
      expect((await vault.read("list")).rows[0]).toMatchObject({
        ...fields,
        password: null,
      });
      expect((await vault.read()).rows[0]).toMatchObject(fields);
      if (!created.id) {
        throw new Error("Missing receipt");
      }
      const entry = {
        id: created.id,
        version: 1,
      };
      const updated = await vault.send("update", {
        ...vault.operation(),
        entry,
        fields: {
          ...fields,
          password: "second",
        },
      });
      expect(updated.rows[0]?.version).toBe(2);
      const stale = await api.fetch(passwordUrl(vault.id, "update", entry.id), {
        method: "PATCH",
        headers: {
          Cookie: vault.Cookie,
        },
        body: JSON.stringify({
          ...vault.operation(),
          entry,
          fields,
        }),
      });
      expect(stale.status).toBe(409);
      expect((await vault.read()).rows[0]?.password).toBe("second");
      await vault.send("delete", {
        ...vault.operation(),
        entries: [
          {
            ...entry,
            version: 2,
          },
        ],
      });
      expect((await vault.read()).rows).toEqual([]);
    });

    it("does not echo invalid fields", async () => {
      const vault = await fixture();
      const response = await api.fetch(passwordUrl(vault.id, "create"), {
        method: "POST",
        headers: {
          Cookie: vault.Cookie,
        },
        body: JSON.stringify({
          ...vault.operation(),
          fields: {
            ...fields,
            description: "x".repeat(10_001),
          },
        }),
      });
      expect(response.status).toBe(400);
      expect(await response.text()).not.toContain(fields.password);
      expect((await vault.read()).rows).toHaveLength(0);
    });
  });
});
