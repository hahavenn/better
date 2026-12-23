/**
 * Metadata for the locked view.
 *
 * @module-tag space/passwords
 */
import { expect, it, vi } from "vitest";

import getProtection from "~~/server/services/spaces/values/passwords/__getProtection.js";

const transaction = vi.hoisted(() => vi.fn());
vi.mock("~~/server/repositories/spaces/values/passwords/index.js", () => ({
  default: {
    transaction,
  },
}));

it("exposes the summary and client envelope while withholding private storage fields", async () => {
  const revision = {
    mode: "server",
    generation: 2,
    contentRevision: 3,
    wrappingRevision: 4,
  };
  const get = vi.fn(() => ({
    vault: {
      ...revision,
      cryptoContextId: "context",
      clientEnvelope: null,
      serverEnvelope: {
        keyId: "private",
      },
      fingerprint: "private",
    },
    store: {
      count: vi.fn().mockResolvedValue(6),
    },
  }));
  transaction.mockImplementationOnce((_owner, _ids, run) => run(get));

  expect(await getProtection("owner", "space")).toEqual({
    ...revision,
    count: 6,
    cryptoContextId: "context",
    envelope: null,
  });
  expect(get).toHaveBeenCalledWith("space");
  expect(transaction).toHaveBeenCalledWith(
    "owner",
    [
      "space",
    ],
    expect.any(Function),
  );
});
