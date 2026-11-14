import { defineStore } from "pinia";

import type { FileMetadata } from "~~/shared/types/files.js";

import {
  FILE_ENDPOINTS,
  IMAGE_PREVIEW_MAX_BYTES,
  MAX_PARALLEL_PREVIEWS,
  VIDEO_PREVIEW_MAX_BYTES,
} from "~~/shared/constants/files.js";

import createPreview from "~/utils/files/createPreview.js";

import useSafeFetch from "~/composables/useSafeFetch.js";

/**
 * One queued preview and the consumer promise waiting for its result.
 */
type PreviewJob = {
  /**
   * Original metadata used for eligibility checks and protected content access.
   */
  file: FileMetadata;

  /**
   * Browser decoding path used to obtain the preview frame.
   */
  type: "image" | "video";

  /**
   * Complete the shared request with an object URL or the file-card fallback.
   */
  resolve: (url: string | null) => void;

  /**
   * Session generation captured when the job entered the queue.
   */
  epoch: number;
};

/**
 * Schedule and retain browser-only previews for the authenticated session.
 *
 * @description
 * Deduplicates requests by file id, starts visible jobs within the preview
 * limit and owns the object URLs until cache eviction or session reset.
 */
const usePreviewsStore = defineStore("filePreviews", () => {
  const request = useSafeFetch();

  /**
   * Cached object URLs; null keeps a failed result until eviction or reset.
   */
  const cache = new Map<string, string | null>();

  /**
   * Visibility checks from consumers waiting for the same file's preview.
   */
  const visibility = new Map<string, Set<() => boolean>>();

  /**
   * Shared promises that deduplicate queued and running requests by file id.
   */
  const pending = new Map<string, Promise<string | null>>();

  /**
   * Jobs awaiting a free preview slot, in request order.
   */
  const jobs: PreviewJob[] = [];

  /**
   * Active fetch and decoding controllers to abort when the session ends.
   */
  const controllers = new Set<AbortController>();

  /**
   * Occupied slots released by worker completion, including after reset.
   */
  let active = 0;

  /**
   * Session generation preventing stale jobs from publishing cache entries.
   */
  let epoch = 0;

  /**
   * Generate one preview and publish its result only to the owning generation.
   *
   * @description
   * Fetches image blobs or checks video access before native decoding. Failures
   * resolve to null; obsolete results and evicted cached URLs are revoked.
   *
   * @param job - Queued file, media type and result callback
   */
  async function __run(job: PreviewJob) {
    const controller = new AbortController();
    controllers.add(controller);
    let url: string | null = null;
    try {
      const endpoint = FILE_ENDPOINTS.CONTENT(job.file.id);
      if (job.type === "image") {
        const result = await request<Blob>(
          endpoint,
          {
            responseType: "blob",
            signal: controller.signal,
          },
          {
            onError: "silent",
          },
        );
        if (result.ok) {
          url = await createPreview(result.data, job.type, controller.signal);
        }
      } else {
        const result = await request(
          endpoint,
          {
            method: "HEAD",
            signal: controller.signal,
          },
          {
            onError: "silent",
          },
        );
        if (result.ok) {
          url = await createPreview(endpoint, job.type, controller.signal);
        }
      }
    } catch {
      url = null;
    } finally {
      controllers.delete(controller);
    }
    if (job.epoch !== epoch) {
      if (url) {
        URL.revokeObjectURL(url);
      }
      job.resolve(null);
      return;
    }
    cache.set(job.file.id, url);
    pending.delete(job.file.id);
    visibility.delete(job.file.id);
    // Bound the in-page cache even when many spaces are visited.
    if (cache.size > 64) {
      const first = cache.keys().next().value;
      if (first) {
        const old = cache.get(first);
        if (old) {
          URL.revokeObjectURL(old);
        }
        cache.delete(first);
      }
    }
    job.resolve(url);
  }

  /**
   * Start the next visible job when preview capacity is available.
   *
   * @description
   * Skips jobs without a visible consumer and resolves them to null. Each
   * worker releases its slot before scheduling the next job.
   */
  function __pump() {
    if (active >= MAX_PARALLEL_PREVIEWS) {
      return;
    }
    while (jobs.length > 0) {
      const job = jobs.shift();
      if (!job) {
        return;
      }
      const visible = [
        ...(visibility.get(job.file.id) ?? []),
      ].some((condition) => condition());
      if (!visible) {
        pending.delete(job.file.id);
        visibility.delete(job.file.id);
        job.resolve(null);
        continue;
      }
      active += 1;
      __run(job).finally(() => {
        active -= 1;
        __pump();
      });
      return;
    }
  }

  /**
   * Reuse a preview result or enqueue one eligible original for processing.
   *
   * @description
   * Applies file-size limits before requesting content and shares pending work
   * between consumers. Visibility is checked again when the queued job starts.
   *
   * @param file - Original metadata with stable id and byte size
   * @param type - Image or video decoding path
   * @param isVisible - Whether this consumer still needs a visible preview
   * @return Preview object URL, or null when skipped, cancelled or unavailable
   */
  function get(
    file: FileMetadata,
    type: "image" | "video",
    isVisible: () => boolean,
  ): Promise<string | null> {
    const limit =
      type === "image" ? IMAGE_PREVIEW_MAX_BYTES : VIDEO_PREVIEW_MAX_BYTES;
    if (!import.meta.client || file.size > limit || file.size === 0) {
      return Promise.resolve(null);
    }
    if (cache.has(file.id)) {
      return Promise.resolve(cache.get(file.id) ?? null);
    }
    const conditions = visibility.get(file.id) ?? new Set<() => boolean>();
    conditions.add(isVisible);
    visibility.set(file.id, conditions);
    const existing = pending.get(file.id);
    if (existing) {
      return existing;
    }
    const promise = new Promise<string | null>((resolve) => {
      jobs.push({
        file,
        type,
        resolve,
        epoch,
      });
    });
    pending.set(file.id, promise);
    __pump();
    return promise;
  }

  /**
   * Cancel preview work and release cached URLs when the session ends.
   *
   * @description
   * Settles queued jobs immediately and invalidates running results through
   * the generation counter. Active workers release their own slots on exit.
   */
  function reset() {
    epoch += 1;
    for (const controller of controllers) {
      controller.abort();
    }
    for (const job of jobs.splice(0)) {
      job.resolve(null);
    }
    for (const url of cache.values()) {
      if (url) {
        URL.revokeObjectURL(url);
      }
    }
    cache.clear();
    pending.clear();
    visibility.clear();
  }

  return {
    get,
    reset,
  };
});

export default usePreviewsStore;
