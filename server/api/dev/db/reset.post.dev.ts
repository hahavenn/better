import { sql } from "drizzle-orm";
import { createError, defineEventHandler, defineRouteMeta } from "#imports";

import type { DevResetDbResponse } from "~~/shared/apiResponses/dev/db/reset";

import db from "~~/server/db";

defineRouteMeta({
  openAPI: {
    description: "Clear all sql database tables",
    responses: {
      200: {
        content: {
          "application/json": {
            example: {
              ok: true,
            },
          },
        },
        description: "Success clear",
      },
      500: {
        description: "Failed reset",
      },
    },
    summary: "Clear all sql database tables",
    tags: [
      "Dev",
    ],
  },
});

export default defineEventHandler({
  async handler(): Promise<DevResetDbResponse> {
    try {
      // Internal sqlite tables are excluded from clearing
      const tables = (
        await db.all<{
          name: string;
        }>(
          sql`SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'`,
        )
      ).map((t) => t.name);

      await Promise.all(tables.map((t) => db.run(sql.raw(`DELETE FROM ${t}`))));
    } catch (error) {
      throw createError({
        status: 500,
        statusText: JSON.stringify(error),
      });
    }

    return {
      ok: true,
    };
  },
});
