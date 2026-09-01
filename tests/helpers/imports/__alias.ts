/**
 * Resolution target for the `#imports` alias in `vitest.config.ts` (unit project).
 *
 * Intentionally empty: in tests `#imports` is fully replaced via `vi.mock("#imports")`,
 * so this module only needs to exist for the alias to resolve.
 */
export {};
