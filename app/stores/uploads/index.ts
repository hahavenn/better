import { defineStore } from "pinia";
import { Upload } from "tus-js-client";
import { computed, shallowRef, watch } from "vue";
import { useNuxtApp, useUserSession } from "#imports";

import type { LoadingGradientType } from "~/types/loading/gradientTypes.js";
import type { UploadTarget, UploadTask } from "~/types/uploads.js";

import {
  FILE_ENDPOINTS,
  MAX_PARALLEL_UPLOADS,
} from "~~/shared/constants/files.js";

import createLocalId from "~/utils/createLocalId.js";
import storageMessageKey from "~/utils/errors/storageMessageKey.js";
import pickGradientType from "~/utils/loading/pickGradientType.js";
import __uploadConsumerMap from "~/utils/uploads/consumers/_.js";
import fingerprint from "~/utils/uploads/fingerprint.js";
import createUploadRecovery from "~/utils/uploads/recovery/index.js";

import useRequestsStore from "~/stores/requests.js";
import useSessionLifecycleStore from "~/stores/sessionLifecycle.js";
import useUserSettingsStateStore from "~/stores/userSettings/state.js";

import useSafeFetch from "~/composables/useSafeFetch.js";
import useToast from "~/composables/useToast.js";

/**
 * Own the authenticated session's upload queue across in-app navigation.
 *
 * @description
 * Schedules ordered batches, verifies file identity and runs bounded tus
 * transfers. Registered adapters own reservation, publication and destination
 * behavior. Best-effort OPFS copies recover originals across page/browser
 * restarts; unavailable copies fall back to manual selection.
 */
const useUploadsStore = defineStore("uploads", () => {
  const request = useSafeFetch();
  const toast = useToast();
  const { $i18n } = useNuxtApp();
  const lifecycle = useSessionLifecycleStore();
  const requests = useRequestsStore();
  const userSettings = useUserSettingsStateStore();
  const { user } = useUserSession();

  /**
   * Optional persistent originals, isolated by authenticated account.
   */
  let recovery: ReturnType<typeof createUploadRecovery> | null = null;
  let recoveryOwner: string | null = null;

  /**
   * One restoration pass per generation, shared by overlapping callers.
   */
  let restoring: Promise<void> | null = null;

  /**
   * Cancellation markers belong only to the restoration still able to revive a task.
   */
  let restoreCancelled: Set<string> | null = null;

  /**
   * Consumer capabilities initialized in this store's application context.
   */
  const consumers = new Map(
    [
      ...__uploadConsumerMap,
    ].map(
      ([key, create]) =>
        [
          key,
          create(),
        ] as const,
    ),
  );

  /**
   * Generic task snapshots consumed by the panel and feature indicators.
   */
  const tasks = shallowRef<UploadTask[]>([]);

  /**
   * Last task's color pair, retained independently of mounted progress views.
   */
  let previousGradientType: LoadingGradientType = 0;

  /**
   * Whether the global transfer panel is expanded.
   */
  const isOpen = shallowRef(false);

  /**
   * Local originals available for upload, keyed by task id.
   */
  const files = new Map<string, File>();

  /**
   * Restored sources need a readability check after browser storage eviction.
   */
  const recoveredFiles = new Set<string>();

  /**
   * Verified content fingerprints reused while the same File remains alive.
   */
  let fingerprints = new WeakMap<File, string>();

  /**
   * Tus clients retained so active requests can be aborted.
   */
  const transfers = new Map<string, Upload>();

  /**
   * Cancellation controllers for hashing and lifecycle API requests.
   */
  const controllers = new Map<string, AbortController>();

  /**
   * Stop callbacks that abort tus and settle its pending transfer promise.
   */
  const stops = new Map<string, () => void>();

  /**
   * Task ids occupying a slot until their worker's finally block releases it.
   */
  const running = new Set<string>();

  /**
   * Session generation used to ignore asynchronous results after reset.
   */
  let generation = 0;

  /**
   * Consumers whose recovery request has started or succeeded this session.
   */
  const restoredConsumers = new Set<string>();

  /**
   * Prevent overlapping attempts to reserve offline selections.
   */
  let reservingWaiting = false;

  /**
   * Number of tasks that have not reached the complete state.
   */
  const pendingCount = computed(
    () => tasks.value.filter((task) => task.status !== "complete").length,
  );

  /**
   * Lazily open the current account's optional browser cache.
   *
   * @return Account-owned cache, or null outside an authenticated browser
   */
  function __recovery() {
    const ownerId = user.value?.id;
    if (
      !(import.meta.client && ownerId) ||
      lifecycle.isEnding ||
      requests.isBlocked
    ) {
      return null;
    }
    if (recoveryOwner !== ownerId) {
      recovery?.close();
      recovery = createUploadRecovery(ownerId);
      recoveryOwner = ownerId;
    }
    return recovery;
  }

  /**
   * Choose persistent progress colors for a newly created or restored task.
   *
   * @return Random variant different from the preceding task's colors
   */
  function __nextGradientType() {
    previousGradientType = pickGradientType(previousGradientType);
    return previousGradientType;
  }

  /**
   * Replace a task snapshot so shallow state subscribers observe the change.
   *
   * @param id - Task to update
   * @param patch - Fields to merge into its current snapshot
   */
  function __patch(id: string, patch: Partial<UploadTask>) {
    tasks.value = tasks.value.map((task) =>
      task.id === id
        ? {
            ...task,
            ...patch,
          }
        : task,
    );
    const current = __task(id);
    if (!current) {
      return;
    }
    if (
      current.status === "complete" ||
      current.status === "expired" ||
      current.error === "mismatch"
    ) {
      files.delete(id);
      recoveredFiles.delete(id);
      __recovery()?.remove(id);
    } else {
      __recovery()
        ?.update(current)
        .catch(() => undefined);
    }
  }

  /**
   * Find the latest snapshot rather than retaining a replaced task object.
   *
   * @param id - Task to find
   * @return Current task, or undefined when it has been removed
   */
  function __task(id: string) {
    return tasks.value.find((task) => task.id === id);
  }

  /**
   * Carry a transport status into the worker's shared failure handling.
   *
   * @param code - HTTP status, or zero when no response is available
   * @param message - Safe server failure reason for persistent feedback
   * @return Error with the numeric status stored as its cause
   */
  function __failure(code: number, message?: string | null) {
    return new Error(message ?? "Upload failed", {
      cause: code,
    });
  }

  /**
   * Explain capacity failures once while keeping each paused task actionable.
   *
   * @param code - HTTP failure status
   * @param message - Safe server message or tus body
   * @return Persistent task error, with toast deduplication owned by the toast store
   */
  function __storageFailure(
    code: number,
    message?: string | null,
  ): UploadTask["error"] {
    const key =
      code === 413 ? "errors.file_too_large" : storageMessageKey(message);
    toast.show({
      description: $i18n.t(key),
      type: "error",
    });
    if (code === 413) {
      return "tooLarge";
    }
    if (key === "errors.storage_unavailable") {
      return "storageUnavailable";
    }
    if (key === "errors.storage_quota") {
      return "storageQuota";
    }
    if (key === "errors.database_storage") {
      return "databaseStorage";
    }
    return "storage";
  }

  /**
   * Reserve an ordered destination batch through its registered consumer.
   *
   * @param entries - Tasks sharing a consumer and opaque destination key
   * @param epoch - Session generation that owns this reservation
   * @return Whether reservation succeeded in the current generation
   */
  async function __reserve(entries: UploadTask[], epoch: number) {
    const destination = entries[0];
    if (!destination) {
      return false;
    }
    const consumer = consumers.get(destination.target.consumer);
    if (!consumer) {
      for (const task of entries) {
        __patch(task.id, {
          status: "error",
          error: "failed",
        });
      }
      return false;
    }
    const response = await consumer.reserve(entries);
    if (epoch !== generation) {
      return false;
    }
    if (!response.ok) {
      const code = response.error.code;
      const storageError =
        code === 507 || code === 413
          ? __storageFailure(code, response.error.message)
          : null;
      for (const task of entries) {
        switch (code) {
          case 507:
          case 413:
            __patch(task.id, {
              status: code === 507 ? "paused" : "error",
              error: storageError,
            });
            break;
          case 0:
          case 503:
            __patch(task.id, {
              status: "waiting",
              error: null,
            });
            break;
          case 404:
          case 410:
            __patch(task.id, {
              status: "expired",
              error: "expired",
            });
            break;
          default:
            __patch(task.id, {
              status: "error",
              error: "failed",
            });
            break;
        }
      }
      return false;
    }
    for (const task of response.data) {
      __patch(task.id, {
        ...task,
        reserved: true,
        bytes: task.offset,
        status: task.fileId ? "complete" : "queued",
        error: null,
      });
    }
    return true;
  }

  /**
   * Retry offline reservations in destination batches without overlapping runs.
   *
   * @description
   * Keeps each destination's selection order and restarts scheduling only
   * while the captured session generation still owns the result.
   */
  async function __reserveWaiting() {
    if (reservingWaiting) {
      return;
    }
    const epoch = generation;
    const groups = new Map<string, UploadTask[]>();
    for (const task of tasks.value.filter(
      (entry) =>
        entry.status === "waiting" && !entry.reserved && files.has(entry.id),
    )) {
      const key = JSON.stringify([
        task.target.consumer,
        task.target.key,
      ]);
      const group = groups.get(key) ?? [];
      group.push(task);
      groups.set(key, group);
      __patch(task.id, {
        status: "reserving",
      });
    }
    if (groups.size === 0) {
      return;
    }
    reservingWaiting = true;
    try {
      // Reserve each destination's waiting selection together to preserve its order.
      await Promise.all(
        [
          ...groups.values(),
        ].map((entries) => __reserve(entries, epoch)),
      );
    } finally {
      if (epoch === generation) {
        reservingWaiting = false;
        __pump();
      }
    }
  }

  /**
   * Transfer a reserved original through tus with progress and auth handling.
   *
   * @param id - Reserved upload id
   * @param file - Local original whose identity was verified by the worker
   * @param epoch - Session generation allowed to publish transport callbacks
   * @return Completion after tus succeeds; rejects on failure or pause
   */
  async function __send(id: string, file: File, epoch: number) {
    return await new Promise<void>((resolve, reject) => {
      const transfer = new Upload(file, {
        uploadUrl: FILE_ENDPOINTS.TRANSPORT(id),
        // A bounded PATCH body also works behind reverse proxies with request-body limits.
        chunkSize: 8 * 1024 * 1024,
        retryDelays: [
          0,
          1000,
          3000,
          5000,
          10_000,
        ],
        storeFingerprintForResuming: false,
        onShouldRetry: (error) => {
          const status = error.originalResponse?.getStatus() ?? 0;
          return (
            status !== 507 &&
            (status < 400 ||
              status >= 500 ||
              status === 409 ||
              status === 423) &&
            navigator.onLine
          );
        },
        onAfterResponse: (_req, response) => {
          if (epoch === generation && response.getStatus() === 401) {
            lifecycle.end();
          }
        },
        onProgress: (bytes) => {
          if (epoch === generation && __task(id)?.status === "uploading") {
            __patch(id, {
              bytes,
            });
          }
        },
        onError: (error) =>
          reject(
            __failure(
              "originalResponse" in error
                ? (error.originalResponse?.getStatus() ?? 0)
                : 0,
              "originalResponse" in error
                ? error.originalResponse?.getBody()
                : null,
            ),
          ),
        onSuccess: () => resolve(),
      });
      transfers.set(id, transfer);
      stops.set(id, () => {
        transfer
          .abort()
          .then(() => reject(new DOMException("Paused", "AbortError")))
          .catch(reject);
      });
      transfer.start();
    });
  }

  /**
   * Verify, transfer and finalize one task within its occupied queue slot.
   *
   * @description
   * Checks reselected content against the stored fingerprint, maps failures to
   * recoverable task states and notifies the consumer after publication.
   * Cleanup and callbacks ignore work belonging to an earlier session.
   *
   * @param id - Task selected by the scheduler
   * @param epoch - Session generation that owns the worker
   */
  async function __start(id: string, epoch: number) {
    const file = files.get(id);
    if (!file) {
      __patch(id, {
        status: "reselect",
      });
      return;
    }
    const controller = new AbortController();
    controllers.set(id, controller);
    try {
      const task = __task(id);
      const consumer = task ? consumers.get(task.target.consumer) : null;
      if (!(task && consumer)) {
        throw __failure(404);
      }
      __patch(id, {
        status: "preparing",
        error: null,
      });
      if (!globalThis.crypto?.subtle) {
        throw __failure(426);
      }
      let value: string;
      try {
        if (recoveredFiles.has(id)) {
          await file.slice(0, 1).arrayBuffer();
        }
        value =
          fingerprints.get(file) ??
          (await fingerprint(file, controller.signal));
      } catch (error) {
        if (
          recoveredFiles.has(id) &&
          epoch === generation &&
          !controller.signal.aborted
        ) {
          files.delete(id);
          recoveredFiles.delete(id);
          __recovery()?.remove(id);
          __patch(id, {
            status: "reselect",
            error: null,
          });
          return;
        }
        throw error;
      }
      fingerprints.set(file, value);
      if (epoch !== generation) {
        return;
      }
      const existing = __task(id)?.fingerprint;
      if (existing && existing !== value) {
        throw __failure(409);
      }
      const identity = await request(
        FILE_ENDPOINTS.FINGERPRINT(id),
        {
          method: "PUT",
          body: {
            fingerprint: value,
          },
          signal: controller.signal,
        },
        {
          onError: "silent",
        },
      );
      if (!identity.ok) {
        throw __failure(identity.error.code, identity.error.message);
      }
      controller.signal.throwIfAborted();
      __patch(id, {
        fingerprint: value,
        status: "uploading",
      });
      await __send(id, file, epoch);
      controller.signal.throwIfAborted();
      if (epoch !== generation) {
        return;
      }
      __patch(id, {
        status: "finalizing",
        bytes: file.size,
      });
      const finished = await consumer.finish(task, controller.signal);
      if (!finished.ok) {
        throw __failure(finished.error.code, finished.error.message);
      }
      if (epoch !== generation) {
        return;
      }
      __patch(id, {
        status: "complete",
        error: null,
        fileId: finished.data.fileId,
        target: finished.data.target,
      });
      if (userSettings.settings.uploadsAutoExpandEnabled) {
        isOpen.value = true;
      }
      const completed = __task(id);
      if (completed) {
        await consumer.onComplete?.(completed);
      }
    } catch (error) {
      if (
        epoch !== generation ||
        controller.signal.aborted ||
        __task(id)?.status === "paused"
      ) {
        return;
      }
      const code =
        error instanceof Error && typeof error.cause === "number"
          ? error.cause
          : 0;
      if (code === 401) {
        lifecycle.end();
        return;
      }
      switch (code) {
        case 507:
        case 413:
          __patch(id, {
            status: code === 507 ? "paused" : "error",
            error: __storageFailure(
              code,
              error instanceof Error ? error.message : null,
            ),
          });
          break;
        case 0:
        case 503:
          __patch(id, {
            status: "waiting",
            error: null,
          });
          break;
        case 404:
        case 410:
          __patch(id, {
            status: "expired",
            error: "expired",
          });
          break;
        case 409:
          __patch(id, {
            status: "error",
            error: "mismatch",
          });
          break;
        case 426:
          __patch(id, {
            status: "error",
            error: "unavailable",
          });
          break;
        default:
          __patch(id, {
            status: "error",
            error: "failed",
          });
          break;
      }
    } finally {
      if (epoch === generation) {
        running.delete(id);
        controllers.delete(id);
        transfers.delete(id);
        stops.delete(id);
        __pump();
      }
    }
  }

  /**
   * Start queued workers within the global limit when the browser is online.
   *
   * @description
   * A slot covers preparation, transfer and finalization. Offline queued tasks
   * become waiting tasks and are not started until connectivity returns.
   */
  function __pump() {
    if (requests.isBlocked) {
      return;
    }
    if (!(import.meta.client && globalThis.navigator.onLine)) {
      tasks.value = tasks.value.map((task) =>
        task.status === "queued"
          ? {
              ...task,
              status: "waiting",
            }
          : task,
      );
      return;
    }
    const available = MAX_PARALLEL_UPLOADS - running.size;
    for (const entry of tasks.value
      .filter((task) => task.status === "queued" && !running.has(task.id))
      .slice(0, Math.max(0, available))) {
      running.add(entry.id);
      __start(entry.id, generation).catch(() => {
        __patch(entry.id, {
          status: "error",
          error: "failed",
        });
      });
    }
  }

  /**
   * Reserve a batch before sending, retaining original selection order.
   *
   * @description
   * A recoverable source may supply the same operation IDs after retry/reload.
   * Reuse matching queue tasks rather than creating a second client upload;
   * ordinary picker selections receive fresh browser-generated IDs.
   *
   * @param originals - Selected, pasted or dropped files
   * @param target - Consumer-owned destination carried without interpretation
   * @param sourceIds - Stable operation ids for an owner's recoverable handoff
   */
  async function enqueue(
    originals: File[],
    target: UploadTarget,
    sourceIds?: readonly string[],
  ) {
    if (originals.length === 0 || requests.isBlocked) {
      return;
    }
    if (!consumers.has(target.consumer)) {
      throw new Error("Upload consumer is not registered");
    }
    const epoch = generation;
    const now = new Date().toISOString();
    const selections = originals.map((file, index) => ({
      file,
      id: sourceIds?.[index] ?? createLocalId(),
    }));
    // Keep each source paired with its ID when existing tasks are filtered out.
    const fresh = selections.filter((selection) => !__task(selection.id));
    await Promise.all(
      selections
        .filter((selection) => __task(selection.id))
        .map(async (selection) => {
          const existing = __task(selection.id);
          if (!existing || existing.status === "complete") {
            return;
          }
          if (
            !globalThis.navigator.onLine &&
            existing.status !== "finalizing"
          ) {
            files.set(existing.id, selection.file);
            __recovery()?.save(existing, selection.file);
            __patch(existing.id, {
              status: "waiting",
              error: null,
            });
            return;
          }
          await resume(existing.id, selection.file);
        }),
    );
    if (epoch !== generation || requests.isBlocked) {
      return;
    }
    const added: UploadTask[] = fresh.map(({ file, id }) => ({
      id,
      mime: file.type.toLowerCase() || "application/octet-stream",
      name: file.name || "file",
      size: file.size,
      target,
      fingerprint: null,
      fileId: null,
      createdAt: now,
      updatedAt: now,
      offset: 0,
      reserved: false,
      bytes: 0,
      gradientType: __nextGradientType(),
      error: null,
      status: "reserving",
    }));
    for (const [index, task] of added.entries()) {
      const file = fresh[index]?.file;
      if (file) {
        files.set(task.id, file);
        __recovery()?.save(task, file);
      }
    }
    tasks.value = [
      ...tasks.value,
      ...added,
    ];
    if (added.length > 0 && userSettings.settings.uploadsAutoExpandEnabled) {
      isOpen.value = true;
    }
    if (!globalThis.navigator.onLine) {
      for (const task of added) {
        __patch(task.id, {
          status: "waiting",
        });
      }
      return;
    }
    await __reserve(added, epoch);
    __pump();
  }

  /**
   * Load each consumer's unfinished uploads without duplicating local tasks.
   *
   * @description
   * Match authoritative server reservations to committed browser originals.
   * Recover offline selections, preserve manual pauses and queue automatic
   * continuation without logging a manual action. Missing originals retain
   * the existing file-reselection fallback. Failed consumers can retry.
   */
  async function restore() {
    if (!(import.meta.client && user.value?.id) || requests.isBlocked) {
      return;
    }
    if (restoring) {
      return await restoring;
    }
    if (restoredConsumers.size === consumers.size) {
      return;
    }
    const epoch = generation;
    const ownerId = user.value.id;
    const cache = __recovery();
    const cancelled = new Set<string>();
    restoreCancelled = cancelled;
    const work = (async () => {
      const cached = (await cache?.list()) ?? [];
      if (epoch !== generation || ownerId !== user.value?.id) {
        return;
      }
      const sources = new Map(
        cached.map((entry) => [
          entry.record.id,
          entry,
        ]),
      );
      const known = new Set(tasks.value.map((task) => task.id));
      for (const source of cached) {
        const record = source.record;
        if (
          source.reserved ||
          known.has(record.id) ||
          cancelled.has(record.id) ||
          !consumers.has(record.target.consumer)
        ) {
          continue;
        }
        files.set(record.id, source.file);
        recoveredFiles.add(record.id);
        tasks.value = [
          ...tasks.value,
          {
            ...record,
            reserved: false,
            bytes: 0,
            gradientType: __nextGradientType(),
            error: null,
            status: source.paused ? "paused" : "waiting",
          },
        ];
      }
      const results = await Promise.allSettled(
        [
          ...consumers,
        ].map(async ([key, consumer]) => {
          if (restoredConsumers.has(key)) {
            return;
          }
          restoredConsumers.add(key);
          const response = await consumer.restore().catch((error: unknown) => {
            if (epoch === generation && ownerId === user.value?.id) {
              restoredConsumers.delete(key);
            }
            throw error;
          });
          if (epoch !== generation || ownerId !== user.value?.id) {
            return;
          }
          if (!response.ok) {
            restoredConsumers.delete(key);
            return;
          }
          const live = new Set(response.data.map((record) => record.id));
          for (const record of response.data) {
            if (known.has(record.id) || cancelled.has(record.id)) {
              continue;
            }
            const current = __task(record.id);
            if (
              current &&
              (current.reserved ||
                ![
                  "waiting",
                  "paused",
                ].includes(current.status))
            ) {
              continue;
            }
            const source = sources.get(record.id);
            const original =
              source?.record.target.consumer === key &&
              source.file.size === record.size
                ? source.file
                : null;
            if (original) {
              files.set(record.id, original);
              recoveredFiles.add(record.id);
            }
            const paused =
              current?.status === "paused" || source?.paused === true;
            const restored: UploadTask = {
              ...record,
              reserved: true,
              bytes: record.offset,
              gradientType: current?.gradientType ?? __nextGradientType(),
              error: null,
              status: original ? (paused ? "paused" : "queued") : "reselect",
            };
            if (current) {
              __patch(record.id, restored);
            } else {
              tasks.value = [
                ...tasks.value,
                restored,
              ];
              cache?.update(restored).catch(() => undefined);
            }
          }
          for (const source of cached) {
            if (
              source.reserved &&
              source.record.target.consumer === key &&
              !live.has(source.record.id) &&
              !known.has(source.record.id)
            ) {
              cache?.remove(source.record.id);
            }
          }
        }),
      );
      const failure = results.find((result) => result.status === "rejected");
      if (failure) {
        throw failure.reason;
      }
      if (epoch === generation && ownerId === user.value?.id) {
        resumeWaiting();
        __pump();
      }
    })();
    restoring = work;
    try {
      await work;
    } finally {
      cancelled.clear();
      if (restoreCancelled === cancelled) {
        restoreCancelled = null;
      }
      if (restoring === work) {
        restoring = null;
      }
    }
  }

  /**
   * Check whether the owning consumer can open a task's destination.
   *
   * @param id - Task displayed in the shared panel
   * @return Whether a destination navigation capability is registered
   */
  function canOpenDestination(id: string) {
    const task = __task(id);
    return Boolean(task && consumers.get(task.target.consumer)?.open);
  }

  /**
   * Delegate destination navigation without inspecting feature context.
   *
   * @param id - Task selected in the shared panel
   */
  async function openDestination(id: string) {
    const task = __task(id);
    if (task) {
      await consumers.get(task.target.consumer)?.open?.(task);
    }
  }

  /**
   * Pause a task by cancelling its current preparation or transfer.
   *
   * @description
   * Reservation, finalization and completed tasks are left untouched. The local
   * original remains available for a later resume attempt.
   *
   * @param id - Task to pause
   * @param log - Whether to record this individual pause action
   */
  function pause(id: string, log = true) {
    const task = __task(id);
    if (
      !task ||
      task.status === "finalizing" ||
      task.status === "reserving" ||
      task.status === "complete"
    ) {
      return;
    }
    __patch(id, {
      status: "paused",
    });
    controllers.get(id)?.abort();
    stops.get(id)?.();
    if (log) {
      globalThis.betterActionLogger?.add("upload.pause");
    }
  }

  /**
   * Requeue an eligible task, optionally accepting a reselected original.
   *
   * @description
   * Checks size immediately and verifies the full fingerprint when its worker
   * starts. Tasks without a local original request reselection instead.
   *
   * @param id - Task to resume or retry
   * @param original - Replacement File selected after reload or a mismatch
   */
  async function resume(id: string, original?: File) {
    if (requests.isBlocked) {
      return;
    }
    const task = __task(id);
    if (
      !task ||
      task.status === "preparing" ||
      task.status === "uploading" ||
      task.status === "finalizing" ||
      task.status === "reserving" ||
      task.status === "complete" ||
      task.status === "expired"
    ) {
      return;
    }
    if (original) {
      if (original.size !== task.size) {
        __patch(id, {
          status: "error",
          error: "mismatch",
        });
        return;
      }
      files.set(id, original);
      recoveredFiles.delete(id);
      __recovery()?.save(task, original);
    }
    if (!files.has(id)) {
      __patch(id, {
        status: "reselect",
      });
      return;
    }
    globalThis.betterActionLogger?.add("upload.resume");
    if (!task.reserved) {
      __patch(id, {
        status: "reserving",
      });
      if (
        !(await __reserve(
          [
            task,
          ],
          generation,
        ))
      ) {
        return;
      }
      if (__task(id)?.status === "complete") {
        return;
      }
    }
    __patch(id, {
      status: "queued",
      error: null,
    });
    __pump();
  }

  /**
   * Stop local work and remove an upload reservation from the server.
   *
   * @description
   * Finalizing tasks cannot be cancelled. Failed deletion keeps the task
   * visible for retry; an already absent or expired reservation is removed.
   *
   * @param id - Task to cancel
   */
  async function cancel(id: string) {
    if (__task(id)?.status === "finalizing") {
      return;
    }
    const epoch = generation;
    const cache = __recovery();
    controllers.get(id)?.abort();
    const transfer = transfers.get(id);
    if (transfer) {
      await transfer.abort();
      stops.get(id)?.();
    }
    const result = await request(
      FILE_ENDPOINTS.UPLOAD(id),
      {
        method: "DELETE",
      },
      {
        onError: "silent",
      },
    );
    if (epoch !== generation) {
      return;
    }
    if (!result.ok && result.error.code !== 404 && result.error.code !== 410) {
      __patch(id, {
        status: "error",
        error: "failed",
      });
      return;
    }
    globalThis.betterActionLogger?.add("upload.cancel");
    restoreCancelled?.add(id);
    cache?.remove(id);
    files.delete(id);
    recoveredFiles.delete(id);
    tasks.value = tasks.value.filter((task) => task.id !== id);
  }

  /**
   * Retry network-waiting tasks that still have their local originals.
   *
   * @description
   * Reserves offline selections and queues existing reservations. Manually
   * paused tasks remain paused.
   */
  function resumeWaiting() {
    if (
      !(import.meta.client && globalThis.navigator.onLine) ||
      requests.isBlocked
    ) {
      return;
    }
    __reserveWaiting();
    tasks.value = tasks.value.map((task) =>
      task.status === "waiting" && task.reserved && files.has(task.id)
        ? {
            ...task,
            status: "queued",
          }
        : task,
    );
    __pump();
  }

  /**
   * Stop active preparation and transfers until connectivity returns.
   *
   * @description
   * Moves interrupted tasks to waiting while retaining their local originals
   * and server reservations for continuation.
   */
  function offline() {
    for (const entry of tasks.value.filter(
      (task) => task.status === "uploading" || task.status === "preparing",
    )) {
      controllers.get(entry.id)?.abort();
      stops.get(entry.id)?.();
      __patch(entry.id, {
        status: "waiting",
      });
    }
  }

  /**
   * Dismiss completed panel entries while retaining their published files.
   */
  function clearCompleted() {
    tasks.value = tasks.value.filter((task) => task.status !== "complete");
  }

  /**
   * Pause session work while retaining task snapshots and local originals.
   *
   * @description
   * Advances the generation before stopping workers so their late callbacks
   * cannot repopulate the cleared queue. Server reservations remain recoverable
   * until they are cancelled, completed or expired. Committed browser copies
   * remain account-scoped for later recovery; pending cache writes stop.
   */
  function __suspend() {
    generation += 1;
    recovery?.close();
    recovery = null;
    recoveryOwner = null;
    restoring = null;
    restoreCancelled?.clear();
    restoreCancelled = null;
    for (const controller of controllers.values()) {
      controller.abort();
    }
    for (const stop of stops.values()) {
      stop();
    }
    controllers.clear();
    stops.clear();
    transfers.clear();
    running.clear();
    tasks.value = tasks.value.map((task) =>
      [
        "queued",
        "waiting",
        "reserving",
        "preparing",
        "uploading",
        "finalizing",
      ].includes(task.status)
        ? {
            ...task,
            status: "paused",
            error: null,
          }
        : task,
    );
    reservingWaiting = false;
  }

  /**
   * Clear session state after stopping workers and invalidating late callbacks.
   */
  function reset() {
    __suspend();
    fingerprints = new WeakMap();
    files.clear();
    recoveredFiles.clear();
    tasks.value = [];
    previousGradientType = 0;
    isOpen.value = false;
    restoredConsumers.clear();
    reservingWaiting = false;
  }

  watch(
    () => requests.isBlocked,
    (blocked) => {
      if (blocked) {
        __suspend();
      }
    },
    {
      flush: "sync",
    },
  );

  return {
    tasks,
    canOpenDestination,
    openDestination,
    pendingCount,
    isOpen,
    enqueue,
    restore,
    pause,
    resume,
    cancel,
    resumeWaiting,
    offline,
    clearCompleted,
    reset,
    /**
     * Check whether a task can resume without asking for its original again.
     *
     * @param id - Task to inspect
     * @return Whether its local File is retained by this store
     */
    hasFile: (id: string) => files.has(id),
  };
});

export default useUploadsStore;
