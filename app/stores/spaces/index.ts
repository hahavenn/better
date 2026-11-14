import { defineStore } from "pinia";
import { computed, shallowRef } from "#imports";

import type { SafeFetchOnError } from "~/types/fetch/safeFetch.js";
import type { SpacesCreateResponse } from "~~/shared/apiResponses/spaces/create.js";
import type { SpacesDuplicateResponse } from "~~/shared/apiResponses/spaces/duplicate.js";
import type { SpacesGetResponse } from "~~/shared/apiResponses/spaces/get.js";
import type { SpacesGetFullResponse } from "~~/shared/apiResponses/spaces/getFull.js";
import type {
  SpaceBase,
  SpaceDataToCreate,
  SpaceDataToDelete,
  SpaceDataToUpdate,
  SpaceDeletionProtectionUpdate,
  SpacesGetFilters,
} from "~~/shared/types/spaces/core.js";

import { SPACES_ENDPOINTS } from "~~/shared/constants/spaces/endpoints.ts";

import useSafeFetch from "~/composables/useSafeFetch.ts";

import useActiveSpaceStore from "./active.ts";

const useSpacesStore = defineStore("spaces", () => {
  const activeSpaceStore = useActiveSpaceStore();
  const request = useSafeFetch();

  const _spaces = shallowRef<SpacesGetResponse>([]);
  const _fullSpace = shallowRef<SpacesGetFullResponse | null>(null);

  /**
   * Read-only spaces list, fetched via `fetch`
   */
  const spaces = computed(() => _spaces.value);

  /**
   * Read-only full space data, fetched via `fetchFull`
   */
  const fullSpace = computed(() => _fullSpace.value);

  /**
   * Fetch spaces list and write it to the store state on success.
   * Returns fetch result - use `spaces` computed to read the list
   *
   * @param filters - Optional filters of the spaces to fetch
   * @param options - Error reaction of the request (see `SafeFetchOnError`)
   */
  async function fetch(
    filters?: SpacesGetFilters,
    options?: {
      onError?: SafeFetchOnError;
    },
  ) {
    const fetchResult = await request<SpacesGetResponse>(
      SPACES_ENDPOINTS.GET,
      filters
        ? {
            query: filters,
          }
        : undefined,
      options,
    );

    if (fetchResult.ok) {
      _spaces.value = fetchResult.data;

      const activeStillExists = spaces.value.some(
        (space) => space.id === activeSpaceStore.activeId,
      );
      if (!activeStillExists) {
        // Initial load or the previous active space was removed: select
        // the most recently updated remaining space.
        const [lastUpdatedSpace] = spaces.value.toSorted((a, b) =>
          b.updatedAt.localeCompare(a.updatedAt),
        );

        activeSpaceStore.setActive(lastUpdatedSpace?.id ?? null);
      }
    }

    return fetchResult;
  }

  /**
   * Create spaces with given data.
   * Returns creation result - which spaces were created successfully and which
   * failed
   *
   * @description
   * The API accepts an array, but the app currently creates a single space
   * at a time, so notifications assume a single-item result. When batch
   * creation is added, the `success` / `failed` arrays must be reported
   * separately
   *
   * @param spacesToCreate - Spaces to create
   * @param options - Error reaction of the request (see `SafeFetchOnError`)
   */
  function create(
    spacesToCreate: SpaceDataToCreate[],
    options?: {
      onError?: SafeFetchOnError;
    },
  ) {
    return request<SpacesCreateResponse>(
      SPACES_ENDPOINTS.CREATE,
      {
        body: spacesToCreate,
        method: "POST",
      },
      options,
    );
  }

  /**
   * Fetch full space info without changing the rendered full space.
   *
   * @param spaceId - id of the space to fetch
   * @param options - Error reaction of the request (see `SafeFetchOnError`)
   */
  function getFull(
    spaceId: SpaceBase["id"],
    options?: {
      onError?: SafeFetchOnError;
    },
  ) {
    return request<SpacesGetFullResponse>(
      SPACES_ENDPOINTS.GET_FULL(spaceId),
      undefined,
      options,
    );
  }

  /**
   * Fetch full space info (with notes and their values) and write it to
   * the store state on success (`null` on failure).
   * Returns fetch result - use `fullSpace` computed to read the data
   *
   * @param spaceId - id of the space to fetch
   * @param options - Error reaction of the request (see `SafeFetchOnError`)
   */
  async function fetchFull(
    spaceId: SpaceBase["id"],
    options?: {
      onError?: SafeFetchOnError;
    },
  ) {
    const fetchResult = await getFull(spaceId, options);

    if (activeSpaceStore.activeId === spaceId) {
      _fullSpace.value = fetchResult.ok ? fetchResult.data : null;
    }

    return fetchResult;
  }

  /**
   * Duplicate space by id with all its data (notes with their values)
   * and write the created duplicate to the full space state on success
   *
   * @param spaceId - id of the space to duplicate
   * @param options - Error reaction of the request (see `SafeFetchOnError`)
   */
  async function duplicate(
    spaceId: SpaceBase["id"],
    options?: {
      onError?: SafeFetchOnError;
    },
  ) {
    const duplicateResult = await request<SpacesDuplicateResponse>(
      SPACES_ENDPOINTS.DUPLICATE(spaceId),
      {
        method: "POST",
      },
      options,
    );

    if (duplicateResult.ok) {
      _fullSpace.value = duplicateResult.data;
    }

    return duplicateResult;
  }

  /**
   * Update space by id with given data
   *
   * @param spaceId - id of the space to update
   * @param spaceToUpdate - Data to update the space with
   * @param options - Error reaction of the request (see `SafeFetchOnError`)
   */
  function update(
    spaceId: SpaceBase["id"],
    spaceToUpdate: SpaceDataToUpdate,
    options?: {
      onError?: SafeFetchOnError;
    },
  ) {
    return request(
      SPACES_ENDPOINTS.PATCH(spaceId),
      {
        body: spaceToUpdate,
        method: "PATCH",
      },
      options,
    );
  }

  /**
   * Delete space by id with all related space's data
   *
   * @param spaceId - id of the space to delete
   * @param options - Error reaction of the request (see `SafeFetchOnError`)
   */
  function remove(
    spaceId: SpaceBase["id"],
    data?: SpaceDataToDelete,
    options?: {
      onError?: SafeFetchOnError;
    },
  ) {
    return request(
      SPACES_ENDPOINTS.DELETE(spaceId),
      {
        ...(data && Object.keys(data).length > 0
          ? {
              body: data,
            }
          : {}),
        method: "DELETE",
      },
      options,
    );
  }

  /**
   * Enable or disable password protection for space deletion.
   *
   * @param spaceId - id of the space to update
   * @param data - Protection state and current password when disabling it
   * @param options - Error reaction of the request (see `SafeFetchOnError`)
   */
  function updateDeletionProtection(
    spaceId: SpaceBase["id"],
    data: SpaceDeletionProtectionUpdate,
    options?: {
      onError?: SafeFetchOnError;
    },
  ) {
    return request(
      SPACES_ENDPOINTS.DELETION_PROTECTION(spaceId),
      {
        body: data,
        method: "PATCH",
      },
      options,
    );
  }

  /**
   * Reset store state
   */
  function reset() {
    _spaces.value = [];
    _fullSpace.value = null;
  }

  return {
    create,
    duplicate,
    fetch,
    fetchFull,
    getFull,
    fullSpace,
    remove,
    reset,
    update,
    updateDeletionProtection,
    spaces,
  };
});

export default useSpacesStore;
