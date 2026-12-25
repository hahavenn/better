/**
 * Strict administration input contracts.
 *
 * @module-tag admin
 */
import { v4 } from "uuid";
import { describe, expect, it } from "vitest";

import validator from "~~/shared/validators/admin/index.js";

describe("administration validators", () => {
  it("requires real dates, a known category and no pagination", () => {
    const valid = {
      category: "dev",
      file: "2024-02-29.1.log",
    };
    expect(validator.logFile(valid).success).toBe(true);
    for (const file of [
      "2023-02-29.log",
      "../2024-02-29.log",
      "2024-02-29.0.log",
    ]) {
      expect(
        validator.logFile({
          ...valid,
          file,
        }).success,
      ).toBe(false);
    }
    expect(
      validator.logFile({
        ...valid,
        page: 1,
      }).success,
    ).toBe(false);
    expect(
      validator.logFile({
        ...valid,
        category: "other",
      }).success,
    ).toBe(false);
  });
  it("requires an explicit cleanup scope", () => {
    const password = "TestPassword123!";
    expect(
      validator.clear({
        password,
      }).success,
    ).toBe(false);
    expect(
      validator.clear({
        password,
        file: "2026-01-01.log",
        category: null,
      }).success,
    ).toBe(false);
    expect(
      validator.clear({
        password,
        file: null,
        category: null,
      }).success,
    ).toBe(true);
  });
  it("validates feedback filters, state transitions and settings", {
    tags: [
      "error-reports",
    ],
  }, () => {
    const id = v4();
    expect(
      validator.reports({
        type: "error",
      }).data,
    ).toEqual({
      page: 1,
      type: "error",
    });
    expect(
      validator.reports({
        page: 0,
      }).success,
    ).toBe(false);
    expect(
      validator.report({
        id,
      }).success,
    ).toBe(true);
    expect(
      validator.change({
        id,
        status: "new",
      }).success,
    ).toBe(false);
    expect(
      validator.change({
        id,
        status: "unknown",
        previous: "new",
      }).success,
    ).toBe(false);
    expect(
      validator.remove({
        id,
      }).success,
    ).toBe(false);
    expect(
      validator.reportSettings({
        enabled: false,
      }).success,
    ).toBe(true);
    expect(
      validator.reportSettings({
        enabled: 1,
      }).success,
    ).toBe(false);
  });
  it("requires attachment ownership identifiers and an explicit preview flag", {
    tags: [
      "error-reports",
      "files",
    ],
  }, () => {
    const input = {
      id: v4(),
      attachmentId: v4(),
    };
    expect(
      validator.attachment({
        ...input,
        preview: "1",
      }).success,
    ).toBe(true);
    expect(
      validator.attachment({
        ...input,
        preview: "true",
      }).success,
    ).toBe(false);
    expect(
      validator.attachment({
        attachmentId: input.attachmentId,
      }).success,
    ).toBe(false);
  });
});
