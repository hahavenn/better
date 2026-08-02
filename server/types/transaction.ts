import type db from "../db";

/**
 * Type of drizzle transaction
 */
export type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0];
