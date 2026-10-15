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
      await db.execute(
        sql`DO $$
          DECLARE
            table_names text;
          BEGIN
            SELECT string_agg(format('%I.%I', schemaname, tablename), ', ')
            INTO table_names
            FROM pg_tables
            WHERE schemaname = current_schema();

            IF table_names IS NOT NULL THEN
              EXECUTE 'TRUNCATE TABLE ' || table_names || ' RESTART IDENTITY CASCADE';
            END IF;
          END
        $$`,
      );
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
