import type { UploadTask } from "~~/app/types/uploads.js";

import createBaseData from "~~/tests/helpers/files/__createBaseData.js";

/**
 * Build a generic task with an opaque feature destination.
 *
 * @param overrides - Scenario-specific task state
 * @return Independent upload task
 */
export default function (overrides: Partial<UploadTask> = {}): UploadTask {
  return {
    ...createBaseData(),
    fingerprint: null,
    fileId: null,
    offset: 0,
    target: {
      consumer: "fixture",
      key: "destination",
      context: {
        opaque: true,
      },
    },
    bytes: 0,
    gradientType: 0,
    reserved: true,
    error: null,
    status: "queued",
    createdAt: "2026-11-13T00:00:00.000Z",
    updatedAt: "2026-11-13T00:00:00.000Z",
    ...overrides,
  };
}
