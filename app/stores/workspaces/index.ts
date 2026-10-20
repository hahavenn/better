import { defineStore } from "pinia";
import { computed, shallowRef } from "#imports";

import type { SafeFetchOnError } from "~/types/fetch/safeFetch.js";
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

import useSafeFetch from "~/composables/useSafeFetch.ts";

import useActiveWorkspaceStore from "./active.ts";

const useWorkspacesStore = defineStore("workspaces", () => {
  const activeWorkspaceStore = useActiveWorkspaceStore();
  const request = useSafeFetch();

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
   *
   * @param filters - Optional filters of the workspaces to fetch
   * @param options - Error reaction of the request (see `SafeFetchOnError`)
   */
  async function fetch(
    filters?: WorkspacesGetFilters,
    options?: {
      onError?: SafeFetchOnError;
    },
  ) {
    const fetchResult = await request<WorkspacesGetResponse>(
      WORKSPACES_ENDPOINTS.GET,
      filters
        ? {
            query: filters,
          }
        : undefined,
      options,
    );

    if (fetchResult.ok) {
      _workspaces.value = fetchResult.data;

      const activeStillExists = workspaces.value.some(
        (workspace) => workspace.id === activeWorkspaceStore.activeId,
      );
      if (!activeStillExists) {
        // Initial load or the previous active workspace was removed: select
        // the most recently updated remaining workspace.
        const [lastUpdatedWorkspace] = workspaces.value.toSorted((a, b) =>
          b.updatedAt.localeCompare(a.updatedAt),
        );

        activeWorkspaceStore.setActive(lastUpdatedWorkspace?.id ?? null);
      }
    }

    return fetchResult;
  }

  /**
   * Create workspaces with given data.
   * Returns creation result - which workspaces were created successfully and which failed
   *
   * @description
   * The API accepts an array, but the app currently creates a single workspace
   * at a time, so notifications assume a single-item result. When batch
   * creation is added, the `success` / `failed` arrays must be reported
   * separately
   *
   * @param workspacesToCreate - Workspaces to create
   * @param options - Error reaction of the request (see `SafeFetchOnError`)
   */
  function create(
    workspacesToCreate: WorkspaceDataToCreate[],
    options?: {
      onError?: SafeFetchOnError;
    },
  ) {
    return request<WorkspacesCreateResponse>(
      WORKSPACES_ENDPOINTS.CREATE,
      {
        body: workspacesToCreate,
        method: "POST",
      },
      options,
    );
  }

  /**
   * Fetch full workspace info without changing the rendered full workspace.
   *
   * @param workspaceId - id of the workspace to fetch
   * @param options - Error reaction of the request (see `SafeFetchOnError`)
   */
  function getFull(
    workspaceId: WorkspaceBase["id"],
    options?: {
      onError?: SafeFetchOnError;
    },
  ) {
    return request<WorkspacesGetFullResponse>(
      WORKSPACES_ENDPOINTS.GET_FULL(workspaceId),
      undefined,
      options,
    );
  }

  /**
   * Fetch full workspace info (with notes and their values) and write it to
   * the store state on success (`null` on failure).
   * Returns fetch result - use `fullWorkspace` computed to read the data
   *
   * @param workspaceId - id of the workspace to fetch
   * @param options - Error reaction of the request (see `SafeFetchOnError`)
   */
  async function fetchFull(
    workspaceId: WorkspaceBase["id"],
    options?: {
      onError?: SafeFetchOnError;
    },
  ) {
    const fetchResult = await getFull(workspaceId, options);

    _fullWorkspace.value = fetchResult.ok ? fetchResult.data : null;

    return fetchResult;
  }

  /**
   * Duplicate workspace by id with all its data (notes with their values)
   * and write the created duplicate to the full workspace state on success
   *
   * @param workspaceId - id of the workspace to duplicate
   * @param options - Error reaction of the request (see `SafeFetchOnError`)
   */
  async function duplicate(
    workspaceId: WorkspaceBase["id"],
    options?: {
      onError?: SafeFetchOnError;
    },
  ) {
    const duplicateResult = await request<WorkspacesDuplicateResponse>(
      WORKSPACES_ENDPOINTS.DUPLICATE(workspaceId),
      {
        method: "POST",
      },
      options,
    );

    if (duplicateResult.ok) {
      _fullWorkspace.value = duplicateResult.data;
    }

    return duplicateResult;
  }

  /**
   * Update workspace by id with given data
   *
   * @param workspaceId - id of the workspace to update
   * @param workspaceToUpdate - Data to update the workspace with
   * @param options - Error reaction of the request (see `SafeFetchOnError`)
   */
  function update(
    workspaceId: WorkspaceBase["id"],
    workspaceToUpdate: WorkspaceDataToUpdate,
    options?: {
      onError?: SafeFetchOnError;
    },
  ) {
    return request(
      WORKSPACES_ENDPOINTS.PATCH(workspaceId),
      {
        body: workspaceToUpdate,
        method: "PATCH",
      },
      options,
    );
  }

  /**
   * Delete workspace by id with all related workspace's data
   *
   * @param workspaceId - id of the workspace to delete
   * @param options - Error reaction of the request (see `SafeFetchOnError`)
   */
  function remove(
    workspaceId: WorkspaceBase["id"],
    options?: {
      onError?: SafeFetchOnError;
    },
  ) {
    return request(
      WORKSPACES_ENDPOINTS.DELETE(workspaceId),
      {
        method: "DELETE",
      },
      options,
    );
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
    getFull,
    fullWorkspace,
    remove,
    reset,
    update,
    workspaces,
  };
});

export default useWorkspacesStore;
