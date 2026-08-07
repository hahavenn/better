import { expect } from "vitest";

declare module "vitest" {
  // biome-ignore lint/style/useConsistentTypeDefinitions: due to vitest
  interface Assertion {
    toBeValidISODate: () => void;
  }
}

expect.extend({
  /**
   * Checks given variable to be valid ISO date string
   */
  toBeValidISODate(received: unknown) {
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
