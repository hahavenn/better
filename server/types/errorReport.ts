import type { errorReportsTable } from "~~/server/db/schemas/errorReports.js";

export type DbErrorReport = typeof errorReportsTable.$inferSelect;
