import type { usersTable } from "../db/schemas/users.js";

export type DbUser = typeof usersTable.$inferSelect;
