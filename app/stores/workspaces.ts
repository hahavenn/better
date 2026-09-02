import { defineStore } from "pinia";
import { computed, shallowRef } from "#imports";

import type { SafeFetchResult } from "~/utils/fetch/safeFetch.js";
import type { WorkspacesCreateResponse } from "~~/shared/apiResponses/workspaces/create.js";
import type { WorkspacesGetResponse } from "~~/shared/apiResponses/workspaces/get.js";
import type { WorkspacesGetFullResponse } from "~~/shared/apiResponses/workspaces/getFull.js";
import type {
  WorkspaceBase,
  WorkspaceDataToCreate,
  WorkspaceDataToUpdate,
  WorkspacesGetFilters,
} from "~~/shared/types/workspaces.js";

import { WORKSPACES_ENDPOINTS } from "~~/shared/constants/workspaces.js";

import safeFetch from "~/utils/fetch/safeFetch.js";

const useWorkspacesStore = defineStore("workspaces", () => {
  const _workspaces = shallowRef<WorkspacesGetResponse>([]);

  /**
   * Read-only workspaces list, fetched via `fetch`
   */
  const workspaces = computed(() => _workspaces.value);

  /**
   * Fetch workspaces list and write it to the store state on success.
   * Returns fetch result - use `workspaces` computed to read the list
   */
  async function fetch(
    filters?: WorkspacesGetFilters,
  ): Promise<SafeFetchResult<WorkspacesGetResponse>> {
    const fetchResult = await safeFetch<WorkspacesGetResponse>(
      WORKSPACES_ENDPOINTS.GET,
      filters
        ? {
            query: filters,
          }
        : undefined,
    );

    if (fetchResult.ok) {
      _workspaces.value = fetchResult.data;
    }

    return fetchResult;
  }

  /**
   * Create workspaces with given data.
   * Returns creation result - which workspaces were created successfully and which failed
   */
  function create(
    workspacesToCreate: WorkspaceDataToCreate[],
  ): Promise<SafeFetchResult<WorkspacesCreateResponse>> {
    return safeFetch<WorkspacesCreateResponse>(WORKSPACES_ENDPOINTS.CREATE, {
      body: workspacesToCreate,
      method: "POST",
    });
  }

  /**
   * Get full workspace info (with notes and their values) by workspace id
   */
  function getFull(
    workspaceId: WorkspaceBase["id"],
  ): Promise<SafeFetchResult<WorkspacesGetFullResponse>> {
    return safeFetch<WorkspacesGetFullResponse>(
      WORKSPACES_ENDPOINTS.GET_FULL(workspaceId),
    );
  }

  /**
   * Update workspace by id with given data
   */
  function update(
    workspaceId: WorkspaceBase["id"],
    workspaceToUpdate: WorkspaceDataToUpdate,
  ): Promise<SafeFetchResult<null>> {
    return safeFetch<null>(WORKSPACES_ENDPOINTS.PATCH(workspaceId), {
      body: workspaceToUpdate,
      method: "PATCH",
    });
  }

  /**
   * Delete workspace by id with all related workspace's data
   */
  function remove(
    workspaceId: WorkspaceBase["id"],
  ): Promise<SafeFetchResult<null>> {
    return safeFetch<null>(WORKSPACES_ENDPOINTS.DELETE(workspaceId), {
      method: "DELETE",
    });
  }

  /**
   * Reset store state
   */
  function reset(): void {
    _workspaces.value = [];
  }

  return {
    create,
    fetch,
    getFull,
    remove,
    reset,
    update,
    workspaces,
  };
});

export default useWorkspacesStore;
