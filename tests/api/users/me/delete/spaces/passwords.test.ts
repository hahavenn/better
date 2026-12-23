/**
 * Password space ownership.
 *
 * @module-tag spaces
 * @module-tag space/passwords
 */
import { expect, it } from "vitest";

import { USERS_ENDPOINTS } from "~~/shared/constants/users.js";

import api from "~~/tests/helpers/api/index.js";
import createWithPending from "~~/tests/helpers/spaces/values/passwords/__createWithPending.js";

it("removes live and staged password data with the account", async () => {
  const { vault, counts } = await createWithPending();
  expect(await counts()).toEqual([
    1,
    2,
    1,
    1,
  ]);

  const response = await api.fetch(USERS_ENDPOINTS.ME.DELETE, {
    method: "DELETE",
    headers: {
      Cookie: vault.Cookie,
    },
    body: JSON.stringify(vault.credentials),
  });
  expect(response.status).toBe(204);
  expect(await counts()).toEqual([
    0,
    0,
    0,
    0,
  ]);
});
