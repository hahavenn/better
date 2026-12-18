/**
 * Common space capability contracts.
 *
 * @module-tag spaces
 */
import { describe, expect, it } from "vitest";

import { SPACE_TYPE_CAPABILITIES } from "~~/shared/constants/spaces/capabilities.js";
import { SPACE_TYPES_TUPLE } from "~~/shared/constants/spaces/types.js";

describe("space capabilities", () => {
  it("declares capabilities for exactly the registered types", () => {
    expect(
      Object.keys(SPACE_TYPE_CAPABILITIES).sort((first, second) =>
        first.localeCompare(second),
      ),
    ).toEqual(
      [
        ...SPACE_TYPES_TUPLE,
      ].sort((first, second) => first.localeCompare(second)),
    );
  });

  it.each(SPACE_TYPES_TUPLE)(
    "requires an explicit duplication decision for %s",
    (type) => {
      expect(SPACE_TYPE_CAPABILITIES[type]).toEqual({
        duplicate: expect.any(Boolean),
      });
    },
  );
});
