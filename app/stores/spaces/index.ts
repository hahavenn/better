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

/**
 * Merge archive timestamps without replacing type-specific data or settings.
 *
 * @template T - Base or full space
 * @param space - Representation to keep
 * @param source - Latest known archive state for the same space
 * @return Updated representation, preserving identity when unchanged
 */
function __withArchive<T extends SpaceBase>(
  space: T,
  source: Pick<SpaceBase, "archivedAt" | "updatedAt">,
): T {
  if (source.archivedAt === space.archivedAt) {
    return space;
  }

  return {
    ...space,
    archivedAt: source.archivedAt,
    updatedAt: source.updatedAt,
  };
}

const useSpacesStore = defineStore("spaces", () => {
  const activeSpaceStore = useActiveSpaceStore();
  const request = useSafeFetch();

  const _spaces = shallowRef<SpacesGetResponse>([]);
  const _fullSpace = shallowRef<SpacesGetFullResponse | null>(null);

  /**
   * Read-only spaces list, fetched via `fetch`
   */
  const spaces = computed(() => _spaces.value);

  const unarchivedSpaces = computed(() =>
    spaces.value.filter((space) => !space.archivedAt),
  );
  const archivedSpaces = computed(() =>
    spaces.value
      .filter((space) => space.archivedAt)
      .sort((a, b) => (b.archivedAt ?? "").localeCompare(a.archivedAt ?? "")),
  );
  const isArchive = computed(() =>
    archivedSpaces.value.some(
      (space) => space.id === activeSpaceStore.activeId,
    ),
  );
  let returnSpaceId: string | null = null;
  let session = 0;
  let archiveRevision = 0;
  const pendingArchiveIds = new Set<string>();

  /**
   * Enter the newest archive entry or return to the previous ordinary tab.
   */
  function toggleArchive() {
    if (isArchive.value) {
      // Another client may have archived or deleted the previous tab.
      const previous = unarchivedSpaces.value.find(
        (item) => item.id === returnSpaceId,
      );
      selectAvailableSpace(previous?.id ?? null);
      returnSpaceId = null;
      return;
    }

    const newest = archivedSpaces.value[0];
    if (newest) {
      returnSpaceId = activeSpaceStore.activeId;
      activeSpaceStore.setActive(newest.id);
    }
  }

  /**
   * Persist the transition before moving tabs. Keep the full cache in sync
   * even when restoration leaves the same space selected.
   *
   * @param id - Space to change
   * @param archivedAt - Archive time or null to restore
   * @param neighborId - Adjacent visible tab after archiving
   * @return Whether this session applied the change
   */
  async function setArchive(
    id: string,
    archivedAt: string | null,
    neighborId?: string,
  ) {
    const space = spaces.value.find((item) => item.id === id);
    if (
      !space ||
      Boolean(space.archivedAt) === Boolean(archivedAt) ||
      pendingArchiveIds.has(id)
    ) {
      return false;
    }

    const initialSession = session;
    const initialId = activeSpaceStore.activeId;
    const change = {
      archivedAt,
      updatedAt: archivedAt ?? new Date().toISOString(),
    };
    pendingArchiveIds.add(id);
    try {
      const result = await update(id, change);
      if (!result.ok || session !== initialSession) {
        return false;
      }

      archiveRevision += 1;
      _spaces.value = spaces.value.map((item) =>
        item.id === id ? __withArchive(item, change) : item,
      );
      if (_fullSpace.value?.id === id) {
        _fullSpace.value = __withArchive(_fullSpace.value, change);
      }

      if (activeSpaceStore.activeId === initialId) {
        const neighbor = unarchivedSpaces.value.find(
          (item) => item.id === neighborId,
        );
        selectAvailableSpace(archivedAt ? (neighbor?.id ?? null) : id);
      }
      return true;
    } finally {
      if (session === initialSession) {
        pendingArchiveIds.delete(id);
      }
    }
  }

  /**
   * Read-only full space data, fetched via `fetchFull`
   */
  const fullSpace = computed(() => _fullSpace.value);

  /**
   * Select an available space or fall back to the most recently updated one.
   *
   * @param id - Requested id, defaulting to the current selection
   */
  function selectAvailableSpace(id: string | null = activeSpaceStore.activeId) {
    const requested = spaces.value.find((space) => space.id === id);
    const selected =
      requested ??
      unarchivedSpaces.value.toSorted((a, b) =>
        b.updatedAt.localeCompare(a.updatedAt),
      )[0];

    activeSpaceStore.setActive(selected?.id ?? null);
  }

  /**
   * Fetch spaces list and write it to the store state on success.
   * Returns fetch result - use `spaces` computed to read the list
   *
   * @param filters - Optional filters of the spaces to fetch
   * @param options - Error handling and optional initial space selection
   */
  async function fetch(
    filters?: SpacesGetFilters,
    options?: {
      onError?: SafeFetchOnError;
      preferredSpaceId?: string | null | undefined;
      /** Let creation finish its handoff before activating the first space. */
      deferSelection?: boolean;
    },
  ) {
    const initialId = activeSpaceStore.activeId;
    const initialSession = session;
    const revision = archiveRevision;
    const fetchResult = await request<SpacesGetResponse>(
      SPACES_ENDPOINTS.GET,
      filters
        ? {
            query: filters,
          }
        : undefined,
      options,
    );

    if (fetchResult.ok && initialSession === session) {
      const wasArchive = isArchive.value;
      // A list read may have started before the successful PATCH. Preserve
      // other list changes, including creations and deletions, from the read.
      if (revision === archiveRevision) {
        _spaces.value = fetchResult.data;
      } else {
        const currentById = new Map(
          spaces.value.map((item) => [
            item.id,
            item,
          ]),
        );
        _spaces.value = fetchResult.data.map((item) => {
          const current = currentById.get(item.id);
          return current ? __withArchive(item, current) : item;
        });
      }

      const cached = _fullSpace.value;
      if (cached) {
        const current = spaces.value.find((space) => space.id === cached.id);
        _fullSpace.value = current ? __withArchive(cached, current) : null;
      }

      if (options?.deferSelection) {
        return fetchResult;
      }

      if (
        wasArchive &&
        initialId === activeSpaceStore.activeId &&
        !spaces.value.some((space) => space.id === initialId)
      ) {
        selectAvailableSpace(
          options?.preferredSpaceId ??
            archivedSpaces.value[0]?.id ??
            returnSpaceId,
        );
        return fetchResult;
      }

      // A tab selected while the list was loading takes precedence.
      selectAvailableSpace(
        initialId === activeSpaceStore.activeId
          ? options?.preferredSpaceId
          : undefined,
      );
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
   * @param options - Error handling and cancellation for the requesting view
   */
  function getFull(
    spaceId: SpaceBase["id"],
    options?: {
      onError?: SafeFetchOnError;
      signal?: AbortSignal;
    },
  ) {
    return request<SpacesGetFullResponse>(
      SPACES_ENDPOINTS.GET_FULL(spaceId),
      options?.signal
        ? {
            signal: options.signal,
          }
        : undefined,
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
    const initialSession = session;
    const revision = archiveRevision;
    const fetchResult = await getFull(spaceId, options);

    if (initialSession === session && activeSpaceStore.activeId === spaceId) {
      const full = fetchResult.ok ? fetchResult.data : null;
      const current = spaces.value.find((item) => item.id === spaceId);
      if (full && current && revision !== archiveRevision) {
        _fullSpace.value = __withArchive(full, current);
      } else {
        _fullSpace.value = full;
        if (full && current && current.archivedAt !== full.archivedAt) {
          // Another client changed the archive state since the list read.
          _spaces.value = spaces.value.map((item) =>
            item.id === spaceId ? __withArchive(item, full) : item,
          );
        }
      }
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
    const initialSession = session;
    const duplicateResult = await request<SpacesDuplicateResponse>(
      SPACES_ENDPOINTS.DUPLICATE(spaceId),
      {
        method: "POST",
      },
      options,
    );

    if (duplicateResult.ok && initialSession === session) {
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
    session += 1;
    pendingArchiveIds.clear();
    returnSpaceId = null;
    activeSpaceStore.reset();
    _spaces.value = [];
    _fullSpace.value = null;
  }

  return {
    archivedSpaces,
    create,
    duplicate,
    fetch,
    fetchFull,
    getFull,
    fullSpace,
    isArchive,
    remove,
    reset,
    selectAvailableSpace,
    setArchive,
    spaces,
    toggleArchive,
    unarchivedSpaces,
    update,
    updateDeletionProtection,
  };
});

export default useSpacesStore;
