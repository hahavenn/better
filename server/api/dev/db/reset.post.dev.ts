import { createError, defineEventHandler, defineRouteMeta, readBody } from "#imports";

import { sql } from "drizzle-orm";
import db from "~~/server/db";

import type { DevResetDbResponse } from "~~/shared/apiResponses/dev/db/reset";

defineRouteMeta({
  openAPI: {
    tags: ["Dev"],
    description: "Clear provided sql databases",
    summary: "Clear provided sql databases",
    responses: {
      200: {
        description: "Success clear",
        content: {
          "application/json": {
            example: {
              ok: true,
            },
          },
        },
      },
      500: {
        description: "Failed reset",
      },
    },
  },
});

export default defineEventHandler({
  async handler(event): Promise<DevResetDbResponse> {
    try {
      const tables = (await readBody(event)).tables as string[]
      await Promise.all(tables.map(t => db.run(sql.raw(`DELETE FROM ${t}`))))
    } catch (error) {
      throw createError({
        status: 500,
        statusText: JSON.stringify(error)
      })
    }

    return { ok: true };
  },
});
