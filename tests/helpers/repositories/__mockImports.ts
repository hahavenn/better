import { vi } from "vitest";

/**
 * Shared test helpers for repository unit tests.
 *
 * Repositories import `isSQLiteError`, `logger`, `withDbRetry` from `#imports`
 * (Nuxt auto-imports), which is unavailable in the node test environment.
 * Importing this module registers `vi.mock("#imports")` so the module (the
 * alias resolves to `tests/helpers/imports/__alias.ts`, see `vitest.config.ts`) is
 * replaced with:
 * - `isSQLiteError` — real implementation (needed to test SQLite error shape detection)
 * - `logger` — a shared `vi.fn` (`loggerMock`, asserted in tests)
 * - `withDbRetry` — identity, otherwise SQLITE_BUSY tests would wait ~3s for
 *   5 real retry attempts with exponential backoff
 *
 * Also registers `vi.mock("~~/server/db/index.js")`, replacing the real db
 * client (libsql/drizzle connection to `dev.db`) with `dbMock` exposing the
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
const { dbMock, loggerMock } = vi.hoisted(() => ({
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
  const { default: isSQLiteError } = await import(
    "~~/server/utils/typeGuards/isSQLiteError.js"
  );

  return {
    isSQLiteError,
    logger: loggerMock,
    withDbRetry: (operation: () => Promise<unknown>): Promise<unknown> =>
      operation(),
  };
});

vi.mock("~~/server/db/index.js", () => ({
  default: dbMock,
}));

export { dbMock, loggerMock };
