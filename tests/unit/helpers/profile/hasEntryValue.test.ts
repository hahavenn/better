/**
 * Profile entry presence rules.
 *
 * @module-tag profile
 */
import { describe, expect, it } from "vitest";

import hasEntryValue from "~~/shared/helpers/profile/hasEntryValue.js";

describe("hasEntryValue", () => {
  it.each([
    "",
    " ",
    "\n\t ",
  ])("ignores blank value %j even with a label", (value) => {
    expect(
      hasEntryValue({
        value,
      }),
    ).toBe(false);
  });
  it.each([
    "x",
    "  arbitrary text  ",
    "not-a-url",
    "0",
  ])("keeps unrestricted nonempty value %j", (value) => {
    expect(
      hasEntryValue({
        value,
      }),
    ).toBe(true);
  });
});
