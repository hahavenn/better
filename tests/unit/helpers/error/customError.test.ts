import { describe, expect, it } from "vitest";

import CustomError from "~~/shared/helpers/error/customError.js";

describe("CustomError", () => {
  describe("check", () => {
    it.each([
      [
        "CONFLICT",
        CustomError.codes.CONFLICT,
      ],
      [
        "DUPLICATE",
        CustomError.codes.DUPLICATE,
      ],
      [
        "EXPIRED",
        CustomError.codes.EXPIRED,
      ],
      [
        "FATAL",
        CustomError.codes.FATAL,
      ],
      [
        "INVALID",
        CustomError.codes.INVALID,
      ],
      [
        "INVALID_KEY",
        CustomError.codes.INVALID_KEY,
      ],
      [
        "NOT_FOUND",
        CustomError.codes.NOT_FOUND,
      ],
      [
        "RETRY",
        CustomError.codes.RETRY,
      ],
      [
        "STORAGE",
        CustomError.codes.STORAGE,
      ],
      [
        "TOO_LARGE",
        CustomError.codes.TOO_LARGE,
      ],
      [
        "UNSUPPORTED",
        CustomError.codes.UNSUPPORTED,
      ],
      [
        "WRONG_PASSWORD",
        CustomError.codes.WRONG_PASSWORD,
      ],
    ])("returns true for valid error with code %s", (_name, code) => {
      expect(
        CustomError.check({
          code,
          message: "something failed",
        }),
      ).toBe(true);
    });

    it("narrows the error type so message and code are accessible", () => {
      const error: unknown = CustomError.create({
        code: CustomError.codes.FATAL,
        message: "fatal failure",
      });

      if (CustomError.check(error)) {
        expect(error.code).toBe("fatal");
        expect(error.message).toBe("fatal failure");
      } else {
        expect.unreachable("expected error to be narrowed as CustomErrorType");
      }
    });

    it.each([
      [
        "null",
        null,
      ],
      [
        "undefined",
        undefined,
      ],
      [
        "string",
        "error",
      ],
      [
        "number",
        5,
      ],
      [
        "boolean",
        true,
      ],
    ])("returns false for %s", (_name, value) => {
      expect(CustomError.check(value)).toBe(false);
    });

    it("returns false for object without message", () => {
      expect(
        CustomError.check({
          code: CustomError.codes.FATAL,
        }),
      ).toBe(false);
    });

    it("returns false for object without code", () => {
      expect(
        CustomError.check({
          message: "something failed",
        }),
      ).toBe(false);
    });

    it("returns false when message is not a string", () => {
      expect(
        CustomError.check({
          code: CustomError.codes.FATAL,
          message: 5,
        }),
      ).toBe(false);
    });

    it("returns false when code is not a string", () => {
      expect(
        CustomError.check({
          code: 5,
          message: "something failed",
        }),
      ).toBe(false);
    });

    it("returns false when code is not one of known codes", () => {
      expect(
        CustomError.check({
          code: "unknownCode",
          message: "something failed",
        }),
      ).toBe(false);
    });
  });

  describe("codes", () => {
    it("exposes all error codes", () => {
      expect(CustomError.codes).toStrictEqual({
        EXPIRED: "expired",
        CONFLICT: "conflict",
        DUPLICATE: "duplicate",
        FATAL: "fatal",
        INVALID: "invalid",
        INVALID_KEY: "invalidKey",
        NOT_FOUND: "notFound",
        RETRY: "retry",
        STORAGE: "storage",
        TOO_LARGE: "tooLarge",
        UNSUPPORTED: "unsupported",
        WRONG_PASSWORD: "wrongPassword",
      });
    });
  });

  describe("create", () => {
    it("returns the provided error as is", () => {
      const error = {
        code: CustomError.codes.INVALID,
        message: "invalid input",
      };

      expect(CustomError.create(error)).toBe(error);
    });
  });
});
