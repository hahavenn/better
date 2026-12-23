/**
 * Password batches and key management.
 *
 * @module-tag space/passwords
 */
import { createHash, randomBytes } from "node:crypto";
import { describe, expect, it } from "vitest";

import { passwordUrl } from "~~/shared/constants/spaces/values/passwords/endpoints.js";
import { ARGON_PROFILE } from "~~/shared/constants/spaces/values/passwords/limits.js";

import api from "~~/tests/helpers/api/index.js";
import create from "~~/tests/helpers/spaces/passwords/__createOne.js";
import fixture from "~~/tests/helpers/spaces/values/passwords/__fixture.js";
import open from "~~/tests/helpers/spaces/values/passwords/__open.js";

const fields = {
  login: "Imported",
  password: "Synthetic",
  description: "",
};

describe("Password operations", () => {
  describe("combined", () => {
    it("cancels unpublished rows and commits one full batch once at capacity", async () => {
      const vault = await fixture();
      const records = Array.from(
        {
          length: 100,
        },
        (_, index) => ({
          ...fields,
          login: String(index),
          createdAt: null,
          updatedAt: null,
        }),
      );
      const start = {
        kind: "import",
        total: 100,
        protection: null,
      } as const;
      const part = {
        records,
        nextKey: null,
        offset: 0,
      };
      const cancelled = vault.operation();
      await vault.send("start", {
        ...cancelled,
        ...start,
      });
      await vault.send("part", {
        ...cancelled,
        ...part,
      });
      expect((await vault.read()).rows).toEqual([]);
      expect((await vault.send("cancel", cancelled)).state).toBe("cancelled");
      const batch = vault.operation();
      await vault.send("start", {
        ...batch,
        ...start,
      });
      await vault.send("part", {
        ...batch,
        ...part,
      });
      expect((await vault.send("status", batch)).offset).toBe(100);
      const commit = {
        ...batch,
        nextKey: null,
      };
      expect((await vault.send("commit", commit)).summary.count).toBe(100);
      expect((await vault.send("commit", commit)).state).toBe("done");
      const list = await vault.read("list");
      expect(list.rows).toHaveLength(100);
      expect(list.cursor).toBeNull();
      expect(list.rows.every((row) => row.password === null)).toBe(true);
      const full = await vault.read();
      expect(full.cursor).toBeNull();
      expect(full.rows).toHaveLength(100);
      const ids = full.rows.map((row) => row.id);
      const selection = await vault.send("page", {
        access: vault.access,
        projection: "full",
        ids,
        ascending: false,
        cursor: null,
      });
      expect(selection.rows).toEqual(full.rows);
      const overflow = await api.fetch(passwordUrl(vault.id, "create"), {
        method: "POST",
        headers: {
          Cookie: vault.Cookie,
        },
        body: JSON.stringify({
          ...vault.operation(),
          fields,
        }),
      });
      expect(overflow.status).toBe(409);
    });

    it("splits large full projections by bytes while returning every list row", async () => {
      const vault = await fixture();
      const batch = vault.operation();
      const records = Array.from(
        {
          length: 30,
        },
        (_, index) => ({
          ...fields,
          login: String(index),
          description: "界".repeat(10_000),
          createdAt: null,
          updatedAt: null,
        }),
      );

      await vault.send("start", {
        ...batch,
        kind: "import",
        total: records.length,
        protection: null,
      });
      await vault.send("part", {
        ...batch,
        offset: 0,
        nextKey: null,
        records,
      });
      await vault.send("commit", {
        ...batch,
        nextKey: null,
      });

      const list = await vault.read("list");
      expect(list.rows).toHaveLength(records.length);
      expect(list.cursor).toBeNull();

      const first = await vault.read();
      expect(first.cursor).not.toBeNull();
      const second = await vault.send("page", {
        access: vault.access,
        projection: "full",
        cursor: first.cursor,
        ascending: false,
        ids: null,
      });
      expect(second.cursor).toBeNull();
      expect(
        [
          ...first.rows,
          ...second.rows,
        ].map((row) => row.id),
      ).toEqual(list.rows.map((row) => row.id));
    });

    it("keeps a newer edit when an earlier import attempts to publish", async () => {
      const vault = await fixture();
      const batch = vault.operation();
      await vault.send("start", {
        ...batch,
        kind: "import",
        total: 1,
        protection: null,
      });
      await vault.send("part", {
        ...batch,
        offset: 0,
        nextKey: null,
        records: [
          {
            ...fields,
            createdAt: null,
            updatedAt: null,
          },
        ],
      });
      await vault.send("create", {
        ...vault.operation(),
        fields: {
          ...fields,
          login: "Newer",
        },
      });

      const response = await api.fetch(passwordUrl(vault.id, "commit"), {
        method: "POST",
        headers: {
          Cookie: vault.Cookie,
        },
        body: JSON.stringify({
          ...batch,
          nextKey: null,
        }),
      });
      expect(response.status).toBe(409);
      expect((await vault.read()).rows.map((row) => row.login)).toEqual([
        "Newer",
      ]);
    });

    it("rotates into master mode, rejects a wrong key, rewraps and returns to account access", async () => {
      const vault = await fixture();
      await vault.send("create", {
        ...vault.operation(),
        fields,
      });
      const key = randomBytes(32);
      const nextKey = key.toString("base64");
      const envelope = {
        v: 1,
        salt: randomBytes(16).toString("base64"),
        iv: randomBytes(12).toString("base64"),
        wrapped: randomBytes(48).toString("base64"),
        profile: ARGON_PROFILE,
      } as const;
      const batch = vault.operation();
      await vault.send("start", {
        ...batch,
        kind: "rotate",
        total: 1,
        protection: {
          mode: "master",
          cryptoContextId: vault.metadata.cryptoContextId,
          fingerprint: createHash("sha256").update(key).digest("base64"),
          envelope,
        },
      });
      await vault.send("part", {
        ...batch,
        offset: 0,
        records: [],
        nextKey,
      });
      expect((await vault.read()).summary.mode).toBe("server");
      const receipt = await vault.send("commit", {
        ...batch,
        nextKey,
      });
      expect(receipt.summary).toMatchObject({
        generation: 2,
        mode: "master",
        count: 1,
      });
      const invalid = await api.fetch(passwordUrl(vault.id, "page"), {
        method: "POST",
        headers: {
          Cookie: vault.Cookie,
        },
        body: JSON.stringify({
          access: {
            ...vault.access,
            dek: randomBytes(32).toString("base64"),
          },
          projection: "full",
          ids: null,
          cursor: null,
          ascending: false,
        }),
      });
      expect(invalid.status).toBe(403);
      expect(await invalid.text()).not.toContain(fields.password);

      vault.access.dek = nextKey;
      expect((await vault.read()).rows[0]).toMatchObject(fields);
      const replacement = {
        ...envelope,
        salt: randomBytes(16).toString("base64"),
      };
      await vault.send("change", {
        ...vault.operation(),
        envelope: replacement,
      });
      const reopened = await open(vault.Cookie, vault.id, nextKey);
      expect(reopened.metadata.envelope).toEqual(replacement);
      expect(reopened.metadata.generation).toBe(2);
      await reopened.send("change", {
        ...reopened.operation(),
        envelope: null,
      });
      const account = await open(vault.Cookie, vault.id);
      expect(account.metadata.mode).toBe("server");
      expect((await account.read()).rows[0]).toMatchObject(fields);
    });

    it("copies and moves between independently keyed spaces", async () => {
      const source = await fixture();
      const id = await create(source.Cookie, source.user.id);
      const created = await source.send("create", {
        ...source.operation(),
        fields,
      });
      if (!created.id) {
        throw new Error("Missing entry");
      }
      const entries = [
        {
          id: created.id,
          version: 1,
        },
      ];
      async function transfer(move: boolean) {
        const { access } = await open(source.Cookie, id);
        await source.send("transfer", {
          ...source.operation(),
          entries,
          target: {
            id,
            access,
          },
          move,
        });
        expect((await source.read()).rows).toHaveLength(move ? 0 : 1);
        const destination = await open(source.Cookie, id);
        const { rows } = await destination.read();
        expect(rows).toHaveLength(move ? 2 : 1);
        for (const row of rows) {
          expect(row).toMatchObject(fields);
        }
      }
      await transfer(false);
      await transfer(true);
    });
  });
});
