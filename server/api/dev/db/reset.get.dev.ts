import db from "~~/server/db";
import * as tables from "~~/server/db/schema/_";

import type { DevResetDbResponse } from "~~/shared/types/api_response/dev/db/reset";

defineRouteMeta({
  openAPI: {
    tags: ["Dev"],
    description: "Reset all databases",
    summary: "Reset all databases",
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
  async handler(): Promise<DevResetDbResponse> {
    try {
      for (const key of Object.keys(tables)) {
        const table = { ...tables }[key];

        if (table === undefined) throw new Error("Table is undefined", { cause: table });

        await db.delete(table);
      }
    } catch (error) {
      throw createError({
        status: 500,
        statusText: JSON.stringify(error)
      })
    }

    return { ok: true };
  },
});
