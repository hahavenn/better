import { sql } from "drizzle-orm";
import {
  createError,
  defineEventHandler,
  defineRouteMeta,
  readBody,
} from "#imports";

import type { DevResetDbResponse } from "~~/shared/apiResponses/dev/db/reset";

import db from "~~/server/db";

defineRouteMeta({
  openAPI: {
    description: "Clear provided sql databases",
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
    summary: "Clear provided sql databases",
    tags: [
      "Dev",
    ],
  },
});

export default defineEventHandler({
  async handler(event): Promise<DevResetDbResponse> {
    try {
      const tables = (await readBody(event)).tables as string[];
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
