import { validate } from "uuid";
import { expect } from "vitest";

declare module "vitest" {
  // biome-ignore lint/style/useConsistentTypeDefinitions: due to vitest
  interface Assertion {
    _toBeUUIDv4: () => void;
    _toBeValidISODate: () => void;
  }
}

expect.extend({
  /**
   * Checks given variable to be valid UUID v4 string
   */
  _toBeUUIDv4(received: unknown) {
    if (typeof received !== "string") {
      return {
        message: () => `expected ${received} to be a UUID v4 string`,
        pass: false,
      };
    }
    const pass = validate(received);
    return {
      message: () =>
        `expected ${received} to ${pass ? "not " : ""}be a valid UUID v4`,
      pass,
    };
  },
  /**
   * Checks given variable to be valid ISO date string
   */
  _toBeValidISODate(received: unknown) {
    if (typeof received !== "string") {
      return {
        message: () => `expected ${received} to be a valid ISO date string`,
        pass: false,
      };
    }
    const date = new Date(received);
    const pass =
      date.toString() !== "Invalid Date" && date.toISOString() === received;
    return {
      message: () =>
        `expected ${received} to ${pass ? "not " : ""}be a valid ISO date string`,
      pass,
    };
  },
});
