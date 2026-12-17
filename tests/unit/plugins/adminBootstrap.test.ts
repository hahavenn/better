/**
 * Administrative access and group contracts.
 *
 * @module-tag admin
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

import { USER_GROUP_IDS } from "~~/shared/constants/userGroups.js";

const mocks = vi.hoisted(() => ({
  id: "",
  assign: vi.fn(),
  log: vi.fn(),
}));
vi.mock("#imports", () => ({
  defineNitroPlugin: (setup: unknown) => setup,
  logger: mocks.log,
  useRuntimeConfig: () => ({
    adminUserId: mocks.id,
  }),
}));
vi.mock("~~/server/services/users/index.js", () => ({
  default: {
    assignAdminGroup: mocks.assign,
  },
}));

import plugin from "~~/server/plugins/adminBootstrap.js";

const run = plugin as unknown as () => Promise<void>;
beforeEach(() => {
  vi.resetAllMocks();
  mocks.id = "";
});
describe("administrator startup", () => {
  it("does nothing without configuration", async () => {
    await run();
    expect(mocks.assign).not.toHaveBeenCalled();
    expect(mocks.log).not.toHaveBeenCalled();
  });
  it("rejects invalid IDs without logging the value", async () => {
    mocks.id = "private invalid value";
    await run();
    expect(mocks.assign).not.toHaveBeenCalled();
    expect(mocks.log).toHaveBeenCalledOnce();
    expect(JSON.stringify(mocks.log.mock.calls)).not.toContain(mocks.id);
  });
  it.each([
    {
      data: false,
    },
    {
      error: {
        code: "fatal",
        message: "private",
      },
    },
  ])(
    "diagnoses absent accounts and persistence failure safely",
    async (result) => {
      mocks.id = USER_GROUP_IDS.ADMIN;
      mocks.assign.mockResolvedValue(result);
      await run();
      expect(mocks.log).toHaveBeenCalledOnce();
      expect(JSON.stringify(mocks.log.mock.calls)).not.toContain(mocks.id);
      expect(JSON.stringify(mocks.log.mock.calls)).not.toContain("private");
    },
  );
  it("awaits assignment before startup finishes", async () => {
    mocks.id = USER_GROUP_IDS.ADMIN;
    let settle: ((value: { data: boolean }) => void) | undefined;
    mocks.assign.mockReturnValue(
      new Promise((resolve) => {
        settle = resolve;
      }),
    );
    let finished = false;
    const pending = run().then(() => {
      finished = true;
    });
    await Promise.resolve();
    expect(finished).toBe(false);
    expect(mocks.assign).toHaveBeenCalledWith(mocks.id);
    settle?.({
      data: true,
    });
    await pending;
    expect(finished).toBe(true);
    expect(mocks.log).not.toHaveBeenCalled();
  });
});
