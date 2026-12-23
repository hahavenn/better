/**
 * Password space ownership.
 *
 * @module-tag spaces
 * @module-tag space/passwords
 */
import { expect, it } from "vitest";

import spaces from "~~/tests/helpers/spaces/index.js";
import createWithPending from "~~/tests/helpers/spaces/values/passwords/__createWithPending.js";

it("removes live and staged password data with the space", async () => {
  const { vault, counts } = await createWithPending();
  expect(await counts()).toEqual([
    1,
    2,
    1,
    1,
  ]);

  const response = await spaces.delete(vault.id, vault.Cookie, {
    password: vault.credentials.password,
  });
  expect(response.status).toBe(204);
  expect(await counts()).toEqual([
    0,
    0,
    0,
    0,
  ]);
});
