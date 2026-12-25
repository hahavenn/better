import type z from "zod";

import type { LOG_CATEGORIES } from "~~/shared/constants/admin.js";
import type AdminSchemas from "~~/shared/schemas/admin.js";

/**
 * Normalized request data after defaults and validation have been applied.
 *
 * @template Operation - Operation key in the administrative schema map
 */
export type AdminInput<Operation extends keyof typeof AdminSchemas> = z.output<
  (typeof AdminSchemas)[Operation]
>;

/**
 * Server-managed category shared by writers, inventory and deletion scopes.
 */
export type LogCategory = (typeof LOG_CATEGORIES)[number];
