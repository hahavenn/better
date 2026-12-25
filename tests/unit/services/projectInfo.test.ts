/**
 * Build and runtime diagnostics.
 *
 * @module-tag admin
 */
import { expect, it, vi } from "vitest";

import projectInfo from "~~/server/services/projectInfo.js";

const mocks = vi.hoisted(() => ({
  version: vi.fn(),
  config: vi.fn(),
}));
vi.mock("#imports", () => ({
  useRuntimeConfig: mocks.config,
}));
vi.mock("~~/server/repositories/postgresVersion.js", () => ({
  default: mocks.version,
}));

it("reports unavailable versions as null and propagates database failures", async () => {
  const failure = {
    error: {
      message: "unavailable",
    },
  };
  mocks.version.mockResolvedValueOnce(failure).mockResolvedValueOnce({
    data: "16",
  });
  mocks.config.mockReturnValue({
    projectInfo: {
      version: "0.0.0",
      dependencies: [
        {
          name: "example",
          range: "^1",
          installed: "",
        },
      ],
      devDependencies: [],
    },
  });
  expect(await projectInfo()).toBe(failure);
  expect((await projectInfo()).data).toMatchObject({
    postgres: "16",
    dependencies: [
      {
        name: "example",
        installed: null,
      },
    ],
  });
});
