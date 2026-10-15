import { eq } from "drizzle-orm";
import { isPostgreSQLError, logger, withDbRetry } from "#imports";

import type { RepositoryResult } from "~~/server/types/repository.js";
import type { DbWorkspace } from "~~/server/types/workspaces/index.js";

import LOG_TYPES from "~~/server/constants/logs.js";

import CustomError from "~~/shared/helpers/error/customError.js";

import { workspacesTable } from "~~/server/db/schemas/workspaces.js";

import db from "~~/server/db/index.js";

/**
 * Get workspace data (without values) by id
 *
 * @param toReturn list of fields to return
 */
export default async function (
  id: DbWorkspace["id"],
): RepositoryResult<DbWorkspace>;
export default async function (
  id: DbWorkspace["id"],
  toReturn: [
    keyof DbWorkspace,
    ...(keyof DbWorkspace)[],
  ],
): RepositoryResult<Partial<DbWorkspace> | undefined>;
export default async function (
  id: DbWorkspace["id"],
  toReturn?: [
    keyof DbWorkspace,
    ...(keyof DbWorkspace)[],
  ],
): RepositoryResult<DbWorkspace | Partial<DbWorkspace> | undefined> {
  try {
    const toReturnFields = toReturn
      ? Object.fromEntries(
          toReturn.map((f) => [
            f,
            workspacesTable[f],
          ]),
        )
      : undefined;

    const workspace = await withDbRetry(() =>
      (toReturnFields ? db.select(toReturnFields) : db.select())
        .from(workspacesTable)
        .where(eq(workspacesTable.id, id))
        .then((r) => r[0]),
    );

    if (!workspace) {
      throw CustomError.create({
        code: "notFound",
        message: "Workspace not found",
      });
    }

    if (toReturn) {
      return {
        data: workspace as DbWorkspace | undefined,
      };
    }

    return {
      data: workspace as Partial<DbWorkspace> | undefined,
    };
  } catch (error) {
    if (CustomError.check(error)) {
      return {
        error,
      };
    }

    if (isPostgreSQLError(error)) {
      switch (error.cause.code) {
        case "40001":
        case "40P01": {
          return {
            error: {
              code: CustomError.codes.RETRY,
              message: "Try again later",
            },
          };
        }
        default: {
          logger(error.cause.code, {
            type: LOG_TYPES.DATABASE,
          });
          return {
            error: {
              code: CustomError.codes.FATAL,
              message: "Fatal",
            },
          };
        }
      }
    }

    logger(error);
    return {
      error: {
        code: CustomError.codes.FATAL,
        message: "Fatal",
      },
    };
  }
}
