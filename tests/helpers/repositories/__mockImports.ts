import { type Mock, vi } from "vitest";

type RepositoryDbMock = {
  delete: Mock;
  insert: Mock;
  select: Mock;
  transaction: Mock;
  update: Mock;
};

/**
 * Shared test helpers for repository unit tests.
 *
 * Repositories import `isPostgreSQLError`, `logger`, `withDbRetry` from `#imports`
 * (Nuxt auto-imports), which is unavailable in the node test environment.
 * Importing this module registers `vi.mock("#imports")` so the module (the
 * alias resolves to `tests/helpers/imports/__alias.ts`, see `vitest.config.ts`) is
 * replaced with:
 * - `isPostgreSQLError` — real implementation (needed to test PostgreSQL error shape detection)
 * - `logger` — a shared `vi.fn` (`loggerMock`, asserted in tests)
 * - `withDbRetry` — identity, otherwise 40001 tests would wait ~3s for
 *   5 real retry attempts with exponential backoff
 *
 * Also registers `vi.mock("~~/server/db/index.js")`, replacing the real db
 * PostgreSQL/Drizzle client with `dbMock` exposing the
 * drizzle entry points used by repositories (`select`, `insert`, `update`,
 * `delete`, `transaction`). Each test configures only the methods it needs.
 *
 * Usage in a test file:
 * ```ts
 * import { dbMock, loggerMock } from "~~/tests/helpers/repositories/__mockImports.js";
 * ```
 * The `vi.mock` calls are hoisted above test imports automatically,
 * no explicit invocation is needed.
 */
const {
  dbMock,
  loggerMock,
}: {
  dbMock: RepositoryDbMock;
  loggerMock: Mock;
} = vi.hoisted(() => ({
  dbMock: {
    delete: vi.fn(),
    insert: vi.fn(),
    select: vi.fn(),
    transaction: vi.fn(),
    update: vi.fn(),
  },
  loggerMock: vi.fn(),
}));

vi.mock("#imports", async () => {
  const { default: isPostgreSQLError } = await import(
    "~~/server/utils/typeGuards/isPostgreSQLError.js"
  );

  return {
    isPostgreSQLError,
    logger: loggerMock,
    withDbRetry: (operation: () => Promise<unknown>): Promise<unknown> =>
      operation(),
  };
});

vi.mock("~~/server/db/index.js", () => ({
  default: dbMock,
}));

export { dbMock, loggerMock };
