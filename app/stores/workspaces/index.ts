import { defineStore } from "pinia";
import { computed, shallowRef } from "#imports";

import type { WorkspacesCreateResponse } from "~~/shared/apiResponses/workspaces/create.js";
import type { WorkspacesDuplicateResponse } from "~~/shared/apiResponses/workspaces/duplicate.js";
import type { WorkspacesGetResponse } from "~~/shared/apiResponses/workspaces/get.js";
import type { WorkspacesGetFullResponse } from "~~/shared/apiResponses/workspaces/getFull.js";
import type {
  WorkspaceBase,
  WorkspaceDataToCreate,
  WorkspaceDataToUpdate,
  WorkspacesGetFilters,
} from "~~/shared/types/workspaces/core.js";

import { WORKSPACES_ENDPOINTS } from "~~/shared/constants/workspaces/endpoints.ts";

import safeFetch from "~/utils/fetch/safeFetch.js";

import useActiveWorkspaceStore from "./active.ts";

const useWorkspacesStore = defineStore("workspaces", () => {
  const activeWorkspaceStore = useActiveWorkspaceStore();

  const _workspaces = shallowRef<WorkspacesGetResponse>([]);
  const _fullWorkspace = shallowRef<WorkspacesGetFullResponse | null>(null);

  /**
   * Read-only workspaces list, fetched via `fetch`
   */
  const workspaces = computed(() => _workspaces.value);

  /**
   * Read-only full workspace data, fetched via `fetchFull`
   */
  const fullWorkspace = computed(() => _fullWorkspace.value);

  /**
   * Fetch workspaces list and write it to the store state on success.
   * Returns fetch result - use `workspaces` computed to read the list
   */
  async function fetch(filters?: WorkspacesGetFilters) {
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

      // Set the last updated workspace as active
      const [lastUpdatedWorkspace] = workspaces.value.toSorted((a, b) =>
        b.updatedAt.localeCompare(a.updatedAt),
      );

      activeWorkspaceStore.setActive(lastUpdatedWorkspace?.id ?? null);
    }

    return fetchResult;
  }

  /**
   * Create workspaces with given data.
   * Returns creation result - which workspaces were created successfully and which failed
   */
  function create(workspacesToCreate: WorkspaceDataToCreate[]) {
    return safeFetch<WorkspacesCreateResponse>(WORKSPACES_ENDPOINTS.CREATE, {
      body: workspacesToCreate,
      method: "POST",
    });
  }

  /**
   * Get full workspace info (with notes and their values) by workspace id
   */
  function getFull(workspaceId: WorkspaceBase["id"]) {
    return safeFetch<WorkspacesGetFullResponse>(
      WORKSPACES_ENDPOINTS.GET_FULL(workspaceId),
    );
  }

  /**
   * Fetch full workspace info (with notes and their values) and write it to
   * the store state on success (`null` on failure).
   * Returns fetch result - use `fullWorkspace` computed to read the data
   *
   * @param workspaceId - id of the workspace to fetch
   */
  async function fetchFull(workspaceId: WorkspaceBase["id"]) {
    const fetchResult = await getFull(workspaceId);

    _fullWorkspace.value = fetchResult.ok ? fetchResult.data : null;

    return fetchResult;
  }

  /**
   * Duplicate workspace by id with all its data (notes with their values)
   * and write the created duplicate to the full workspace state on success
   */
  async function duplicate(workspaceId: WorkspaceBase["id"]) {
    const duplicateResult = await safeFetch<WorkspacesDuplicateResponse>(
      WORKSPACES_ENDPOINTS.DUPLICATE(workspaceId),
      {
        method: "POST",
      },
    );

    if (duplicateResult.ok) {
      _fullWorkspace.value = duplicateResult.data;
    }

    return duplicateResult;
  }

  /**
   * Update workspace by id with given data
   */
  function update(
    workspaceId: WorkspaceBase["id"],
    workspaceToUpdate: WorkspaceDataToUpdate,
  ) {
    return safeFetch(WORKSPACES_ENDPOINTS.PATCH(workspaceId), {
      body: workspaceToUpdate,
      method: "PATCH",
    });
  }

  /**
   * Delete workspace by id with all related workspace's data
   */
  function remove(workspaceId: WorkspaceBase["id"]) {
    return safeFetch(WORKSPACES_ENDPOINTS.DELETE(workspaceId), {
      method: "DELETE",
    });
  }

  /**
   * Reset store state
   */
  function reset() {
    _workspaces.value = [];
    _fullWorkspace.value = null;
  }

  return {
    create,
    duplicate,
    fetch,
    fetchFull,
    fullWorkspace,
    getFull,
    remove,
    reset,
    update,
    workspaces,
  };
});

export default useWorkspacesStore;
