/**
 * Tests for settings.
 *
 * @module-tag settings
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { Transaction } from "~~/server/types/transaction.js";

import LOG_TYPES from "~~/server/constants/logs.js";

import CustomError from "~~/shared/helpers/error/customError.js";
import __createPostgreSQLError from "~~/tests/helpers/repositories/__createPostgreSQLError.js";
import { loggerMock } from "~~/tests/helpers/repositories/__mockImports.js";

import runCreateTransaction from "~~/server/repositories/userSettings/__runCreateTransaction.js";

describe("userSettings repository runCreateTransaction", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  function createTransaction(error: unknown) {
    return {
      insert: () => ({
        values: () => Promise.reject(error),
      }),
    } as unknown as Transaction;
  }

  it("rethrows 40001 for the outer transaction", async () => {
    const error = __createPostgreSQLError("40001");

    await expect(
      runCreateTransaction(createTransaction(error), {
        acknowledgedSpaceCreationTutorial: false,
        acknowledgedSpaceTutorials: [],
        animationsDisabled: false,
        dateFormat: "locale",
        relativeDatesEnabled: true,
        timeFormat: "locale",
        timeSecondsEnabled: false,
        timeZone: null,
        weekStartsOn: "locale",
        infoToastsEnabled: true,
        successToastsEnabled: true,
        themePalette: "neutral",
        uploadsAutoExpandEnabled: true,
        userId: "user-id",
      }),
    ).rejects.toBe(error);
  });

  it("logs and returns fatal on another PostgreSQL error", async () => {
    await expect(
      runCreateTransaction(
        createTransaction(__createPostgreSQLError("25006")),
        {
          acknowledgedSpaceCreationTutorial: false,
          acknowledgedSpaceTutorials: [],
          animationsDisabled: false,
          dateFormat: "locale",
          relativeDatesEnabled: true,
          timeFormat: "locale",
          timeSecondsEnabled: false,
          timeZone: null,
          weekStartsOn: "locale",
          infoToastsEnabled: true,
          successToastsEnabled: true,
          themePalette: "neutral",
          uploadsAutoExpandEnabled: true,
          userId: "user-id",
        },
      ),
    ).resolves.toEqual({
      error: {
        code: CustomError.codes.FATAL,
        message: "Fatal",
      },
    });
    expect(loggerMock).toHaveBeenCalledWith("25006", {
      type: LOG_TYPES.DATABASE,
    });
  });
});
