import type {
  PasswordEntryRow,
  PasswordVaultProtection,
  PasswordVaultSummary,
} from "~~/shared/types/spaces/values/passwords/index.js";

/**
 * Matching space after a creation request lost its response.
 */
export type PasswordCreationLookupResponse = {
  id: string;
};

/**
 * Protection metadata used to open the requested space.
 */
export type PasswordProtectionResponse = PasswordVaultProtection;

/**
 * Stable response shape for vault projections and mutation receipts.
 */
export type PasswordResult = {
  /**
   * Committed source counts and revisions at the time of the response.
   */
  summary: PasswordVaultSummary;
  /**
   * Projected entries or write metadata. Empty for receipt-only results.
   */
  rows: PasswordEntryRow[];
  /**
   * Exclusive paging boundary. Null when no further page is available.
   */
  cursor: Pick<PasswordEntryRow, "updatedAt" | "id"> | null;
  /**
   * Number of staged records accepted so far, zero for single commands.
   */
  offset: number;
  /**
   * Batch status. Successful single commands return `done`.
   */
  state: "pending" | "done" | "cancelled";
  /**
   * Resulting ID for create, update or single-entry transfer. Null otherwise.
   */
  id: string | null;
};
