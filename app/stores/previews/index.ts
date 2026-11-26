import { defineStore } from "pinia";
import { watch } from "vue";

import type { FileMetadata } from "~~/shared/types/files.js";

import {
  FILE_ENDPOINTS,
  IMAGE_PREVIEW_MAX_BYTES,
  MAX_PARALLEL_PREVIEWS,
  VIDEO_PREVIEW_MAX_BYTES,
} from "~~/shared/constants/files.js";

import createPreview from "~/utils/files/createPreview.js";

import useRequestsStore from "~/stores/requests.js";

import useSafeFetch from "~/composables/useSafeFetch.js";

type PreviewConsumer = {
  isVisible: () => boolean;
  resolve: (url: string | null) => void;
  signal: AbortSignal | undefined;
  onAbort: () => void;
};

type PreviewJob = {
  file: FileMetadata;
  type: "image" | "video";
  consumers: Set<PreviewConsumer>;
  controller: AbortController;
  epoch: number;
};

const PREVIEW_REQUEST_TIMEOUT = 10_000;

/**
 * Schedule and retain browser-only previews for the authenticated session.
 *
 * @description
 * Deduplicates transport by file id while each caller owns an abortable lease.
 * The last departing caller cancels work; cached URLs live until eviction or
 * session reset. Network waits and native decoding have separate deadlines.
 */
const usePreviewsStore = defineStore("filePreviews", () => {
  const request = useSafeFetch();
  const requests = useRequestsStore();
  const cache = new Map<string, string | null>();
  const pending = new Map<string, PreviewJob>();
  const jobs: PreviewJob[] = [];
  let active = 0;
  let epoch = 0;

  /**
   * Settle callers and release their callbacks and abort listeners.
   *
   * @param job - Completed or abandoned shared work
   * @param url - Result for the remaining callers
   */
  function __settle(job: PreviewJob, url: string | null) {
    if (pending.get(job.file.id) === job) {
      pending.delete(job.file.id);
    }
    for (const consumer of job.consumers) {
      consumer.signal?.removeEventListener("abort", consumer.onAbort);
      consumer.resolve(url);
    }
    job.consumers.clear();
  }

  /**
   * Generate a preview and publish only results still owned by live callers.
   *
   * @param job - Queued original, decoding path and consumer leases
   */
  async function __run(job: PreviewJob) {
    const { controller } = job;
    let url: string | null = null;
    const timeout = setTimeout(
      () => controller.abort(),
      PREVIEW_REQUEST_TIMEOUT,
    );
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
        clearTimeout(timeout);
        if (result.ok && !controller.signal.aborted) {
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
        clearTimeout(timeout);
        if (result.ok && !controller.signal.aborted) {
          url = await createPreview(endpoint, job.type, controller.signal);
        }
      }
    } catch {
      url = null;
    } finally {
      clearTimeout(timeout);
    }
    if (job.epoch !== epoch || pending.get(job.file.id) !== job) {
      if (url) {
        URL.revokeObjectURL(url);
      }
      __settle(job, null);
      return;
    }
    cache.set(job.file.id, url);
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
    __settle(job, url);
  }

  /**
   * Start the next visible job within the preview concurrency limit.
   *
   * @description
   * Invisible queued work releases its consumers. Active workers retain their
   * slot until transport/decoding exits, including after cancellation/reset.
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
      if (
        ![
          ...job.consumers,
        ].some((consumer) => consumer.isVisible())
      ) {
        __settle(job, null);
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
   * Reuse a cached preview or acquire a cancellable lease on shared work.
   *
   * @description
   * Cancelling one caller immediately settles its promise and releases its
   * visibility callback. The last caller also cancels queued or active work;
   * abandoned results are never cached, so a later caller can retry.
   *
   * @param file - Original metadata with stable id and byte size
   * @param type - Image or video decoding path
   * @param isVisible - Whether this consumer still needs a visible preview
   * @param signal - Consumer lifetime, released on invisibility or unmount
   * @return Preview object URL, or null when skipped, cancelled or unavailable
   */
  function get(
    file: FileMetadata,
    type: "image" | "video",
    isVisible: () => boolean,
    signal?: AbortSignal,
  ): Promise<string | null> {
    const limit =
      type === "image" ? IMAGE_PREVIEW_MAX_BYTES : VIDEO_PREVIEW_MAX_BYTES;
    if (
      !import.meta.client ||
      requests.isBlocked ||
      signal?.aborted ||
      file.size > limit ||
      file.size === 0
    ) {
      return Promise.resolve(null);
    }
    if (cache.has(file.id)) {
      return Promise.resolve(cache.get(file.id) ?? null);
    }
    let job = pending.get(file.id);
    if (!job) {
      job = {
        file,
        type,
        consumers: new Set(),
        controller: new AbortController(),
        epoch,
      };
      pending.set(file.id, job);
      jobs.push(job);
    }
    const current = job;
    const promise = new Promise<string | null>((resolve) => {
      const consumer: PreviewConsumer = {
        isVisible,
        resolve,
        signal,
        onAbort: () => {
          current.consumers.delete(consumer);
          signal?.removeEventListener("abort", consumer.onAbort);
          resolve(null);
          if (current.consumers.size === 0) {
            __settle(current, null);
            const index = jobs.indexOf(current);
            if (index !== -1) {
              jobs.splice(index, 1);
            }
            current.controller.abort();
          }
        },
      };
      current.consumers.add(consumer);
      signal?.addEventListener("abort", consumer.onAbort, {
        once: true,
      });
    });
    __pump();
    return promise;
  }

  /**
   * Cancel session work while keeping completed previews available on failure.
   *
   * @description
   * Generation and job identity checks prevent late results from publishing
   * over new requests. Active workers release their slots when they exit.
   */
  function __cancelPending() {
    epoch += 1;
    for (const job of pending.values()) {
      __settle(job, null);
      job.controller.abort();
    }
    jobs.length = 0;
  }

  /**
   * Release pending work and cached URLs after successful session cleanup.
   */
  function reset() {
    __cancelPending();
    for (const url of cache.values()) {
      if (url) {
        URL.revokeObjectURL(url);
      }
    }
    cache.clear();
  }

  watch(
    () => requests.isBlocked,
    (blocked) => {
      if (blocked) {
        __cancelPending();
      }
    },
    {
      flush: "sync",
    },
  );

  return {
    get,
    reset,
  };
});

export default usePreviewsStore;
