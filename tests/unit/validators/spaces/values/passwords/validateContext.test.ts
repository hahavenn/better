/**
 * Password creation recovery requests.
 *
 * @module-tag space/passwords
 */
import { expect, it } from "vitest";

import { validateContext } from "~~/shared/validators/spaces/values/passwords/index.js";

it("accepts only the original creation context ID", () => {
  const value = {
    cryptoContextId: crypto.randomUUID(),
  };
  expect(validateContext(value)).toEqual(value);
  expect(
    validateContext({
      cryptoContextId: "unknown",
    }),
  ).toBeUndefined();
  expect(
    validateContext({
      ...value,
      password: "fixture",
    }),
  ).toBeUndefined();
});
