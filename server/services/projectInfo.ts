import process from "node:process";
import { useRuntimeConfig } from "#imports";

import type { RepositoryResult } from "~~/server/types/repository.js";
import type { ProjectResponse } from "~~/shared/apiResponses/admin/diagnostics.js";

import postgresVersion from "~~/server/repositories/postgresVersion.js";

/**
 * Combine build-time dependency versions with running infrastructure versions.
 *
 * @return Private project information or a database error
 */
export default async function (): RepositoryResult<ProjectResponse> {
  const version = await postgresVersion();
  if (version.error) {
    return version;
  }

  const info = useRuntimeConfig().projectInfo;

  /**
   * Restore nullable installed versions from the runtime configuration.
   *
   * @param items - One group of packages captured by the build
   * @return Complete manifest entries with null for unavailable versions
   */
  const normalizeDependencies = (items: typeof info.dependencies) =>
    items.flatMap(({ name, range, installed }) =>
      name && range
        ? [
            {
              name,
              range,
              installed: installed || null,
            },
          ]
        : [],
    );

  return {
    data: {
      version: info.version,
      dependencies: normalizeDependencies(info.dependencies),
      devDependencies: normalizeDependencies(info.devDependencies),
      node: process.versions.node,
      postgres: version.data,
    },
  };
}
