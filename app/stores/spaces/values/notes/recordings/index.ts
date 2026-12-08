import { defineStore } from "pinia";
import { computed, onScopeDispose, shallowRef, watch } from "vue";
import { useEventListener, useNuxtApp, useUserSession } from "#imports";

import type {
  AudioCapture,
  AudioDraftSource,
  NoteRecording,
  RecordingIssue,
  RecordingKind,
  VideoCapture,
} from "~/types/spaces/values/notes/recordings.js";

import createLocalId from "~/utils/createLocalId.js";
import isCaptureSupported from "~/utils/media/isCaptureSupported.js";
import createWave from "~/utils/spaces/values/notes/recordings/createWave.js";
import createRecovery from "~/utils/spaces/values/notes/recordings/recovery/index.js";
import startAudio from "~/utils/spaces/values/notes/recordings/startAudio.js";
import startVideo from "~/utils/spaces/values/notes/recordings/startVideo.js";
import createUploadTarget from "~/utils/spaces/values/notes/uploads/createTarget.js";

import useRequestsStore from "~/stores/requests.js";
import useNotesStore from "~/stores/spaces/values/notes/index.js";
import useUploadsStore from "~/stores/uploads/index.js";

import useToast from "~/composables/useToast.js";

/**
 * Session-owned resources for one recording.
 *
 * @description
 * Native handles stay outside reactive descriptors and are released by pause,
 * discard or reset according to their lifetime.
 */
type RecordingRuntime = {
  /**
   * @description
   * Cancels pending capture setup when superseded, discarded or reset.
   */
  controller: AbortController;
  /**
   * @description
   * Prevents overlapping resume, finalize and upload operations.
   */
  busy: boolean;
  /**
   * @description
   * Whether this runtime has refreshed a restored draft after claiming it.
   */
  claimed: boolean;
  /**
   * @description
   * Mono PCM blocks and recoverable metadata; null for photo and video.
   */
  source: AudioDraftSource | null;
  /**
   * @description
   * Serial checkpoint writes; deletion waits for this queue to settle.
   */
  pending: Promise<void>;
  /**
   * @description
   * Shared audio stop-and-flush promise awaited before resuming.
   */
  stopping: Promise<void> | null;
  /**
   * @description
   * Active microphone capture handle; detached when pausing begins.
   */
  audio: AudioCapture | null;
  /**
   * @description
   * Encoder retained across pauses to preserve one video container.
   */
  video: VideoCapture | null;
  /**
   * @description
   * Current device or display stream, released on pause or disposal.
   */
  stream: MediaStream | null;
  /**
   * @description
   * Captured photo or finalized video, retained until upload or discard.
   */
  file: Blob | null;
  /**
   * @description
   * Lazy preview object URL, revoked on discard or session reset.
   */
  url: string | null;
  /**
   * @description
   * Monotonic start time in milliseconds for the active segment.
   */
  startedAt: number;
  /**
   * @description
   * Accumulated duration in seconds before the active segment.
   */
  elapsed: number;
};

/**
 * Own Notes capture operations and account-scoped local audio drafts.
 *
 * @description
 * Hardware and working state belong to this authenticated session. Durable PCM
 * checkpoints remain account-owned across page and browser restarts.
 */
const useRecordingsStore = defineStore("noteRecordings", () => {
  // Authenticated account selects the private recovery namespace.
  const { user } = useUserSession();
  // Store-owned notices use shared locale messages.
  const { $i18n } = useNuxtApp();
  // Generic uploads own transfer and publication after handoff.
  const uploads = useUploadsStore();
  // Central session boundary blocks work during session termination.
  const requests = useRequestsStore();
  // Successful note moves and deletions update local draft ownership.
  const notes = useNotesStore();
  // Shared toast queue presents capture and storage feedback.
  const toast = useToast();
  // Reactive UI descriptors are replaced; native resources live in runtime.
  const records = shallowRef<NoteRecording[]>([]);
  // Recording displayed in the capture or preview dialog.
  const openId = shallowRef<string | null>(null);
  // Stream currently exposed to the dialog live video element.
  const liveStream = shallowRef<MediaStream | null>(null);
  // Borrowed URL of the result shown by the preview dialog.
  const previewUrl = shallowRef<string | null>(null);
  // Only this recording may actively capture at a time.
  const activeId = shallowRef<string | null>(null);
  // Session-owned native handles and blobs stay outside Vue reactivity.
  const runtime = new Map<string, RecordingRuntime>();
  // Account-scoped disk access and cross-tab lock owner.
  let recovery: ReturnType<typeof createRecovery> | null = null;
  // Account namespace associated with the current recovery owner.
  let owner: string | null = null;
  // Session generation rejects all results arriving after reset.
  let epoch = 0;
  // Source generation rejects earlier permission and setup results.
  let requestVersion = 0;
  // Deduplicates concurrent account checkpoint enumeration.
  let restoring: Promise<void> | null = null;
  // Single duration timer released on pause, discard and reset.
  let timer: ReturnType<typeof setInterval> | null = null;

  // Descriptor displayed in the capture dialog, independently of activeId.
  const current = computed(
    () => records.value.find((record) => record.id === openId.value) ?? null,
  );
  /**
   * Find the current UI descriptor without retaining a reactive snapshot.
   *
   * @param id - Local recording identifier.
   * @return Descriptor, or undefined after removal.
   */
  const get = (id: string) => records.value.find((record) => record.id === id);
  /**
   * Replace a descriptor and stamp its latest UI change.
   *
   * @param id - Local recording identifier.
   * @param values - Fields to merge into the current descriptor.
   */
  const patch = (id: string, values: Partial<NoteRecording>) => {
    records.value = records.value.map((record) =>
      record.id === id
        ? {
            ...record,
            ...values,
            updatedAt: new Date().toISOString(),
          }
        : record,
    );
  };
  /**
   * Present a localized recording failure or persistence warning.
   *
   * @param issue - Stable issue key shared with recording UI messages.
   */
  const notify = (issue: RecordingIssue) => {
    toast.show({
      description: $i18n.t(`recordings.errors.${issue}`),
      type: issue === "storage" ? "warning" : "error",
    });
  };
  /**
   * Map browser capture errors to user-facing issue categories.
   *
   * @param error - Error thrown by permission or capture APIs.
   * @return Stable issue key; unknown failures use the generic category.
   */
  const errorIssue = (error: unknown): RecordingIssue => {
    if (error instanceof DOMException) {
      if (error.name === "NotAllowedError" || error.name === "SecurityError") {
        return "denied";
      }
      if (error.name === "NotFoundError" || error.name === "NotReadableError") {
        return "unavailable";
      }
      if (error.name === "NotSupportedError") {
        return "unsupported";
      }
    }
    return "failed";
  };

  /**
   * Resolve recovery storage for the current authenticated account.
   *
   * @description
   * Account changes reset runtime resources before opening a new storage owner.
   * Blocked requests and SSR cannot access browser storage.
   * @return Account recovery owner, or null outside an active client
   * session.
   */
  function storage() {
    // Account identifier chooses the recovery namespace.
    const id = user.value?.id;
    if (!id || requests.isBlocked || !import.meta.client) {
      return null;
    }
    if (owner !== id) {
      reset();
      owner = id;
      recovery = createRecovery(id);
    }
    return recovery;
  }

  /**
   * Release the single active recording duration timer.
   *
   * @description
   * Pause, discard and session reset share this release boundary.
   */
  function stopClock() {
    if (timer !== null) {
      clearInterval(timer);
      timer = null;
    }
  }

  /**
   * Start a monotonic duration clock for the active recording.
   *
   * @param id - Recording whose existing duration precedes this segment.
   */
  function startClock(id: string) {
    stopClock();
    // Runtime owner whose native resources this operation may access.
    const operation = runtime.get(id);
    // Descriptor snapshot used for guards and destination metadata.
    const record = get(id);
    if (!(operation && record)) {
      return;
    }
    operation.startedAt = performance.now();
    operation.elapsed = record.duration;
    timer = setInterval(() => {
      if (activeId.value !== id || get(id)?.status !== "recording") {
        return;
      }
      patch(id, {
        duration:
          operation.elapsed + (performance.now() - operation.startedAt) / 1000,
      });
    }, 250);
  }

  /**
   * Mark a draft as memory-only and warn once about lost recovery.
   *
   * @param id - Recording whose local checkpoint could not be saved.
   */
  function storageFailed(id: string) {
    // Descriptor snapshot used for guards and destination metadata.
    const record = get(id);
    if (!record?.persisted) {
      return;
    }
    patch(id, {
      persisted: false,
    });
    notify("storage");
  }

  /**
   * Append mono PCM16 and serialize its durable checkpoint.
   *
   * @description
   * Durable metadata advances only after the corresponding disk block closes.
   * Successful writes replace memory blocks with disk-backed files.
   * @param id - Audio draft receiving the block.
   * @param block - Complete PCM16 block; two bytes represent one sample.
   */
  function append(id: string, block: Blob) {
    // Runtime owner whose native resources this operation may access.
    const operation = runtime.get(id);
    // PCM checkpoint and block references retained for continuation.
    const source = operation?.source;
    if (!(operation && source && get(id))) {
      return;
    }
    // Retain this block slot so disk completion replaces the matching blob.
    const index = source.parts.length;
    source.parts.push(block);
    source.metadata = {
      ...source.metadata,
      chunks: source.metadata.chunks + 1,
      samples: source.metadata.samples + block.size / 2,
      spaceId: get(id)?.spaceId ?? source.metadata.spaceId,
      updatedAt: new Date().toISOString(),
    };
    // Checkpoint snapshot must not change while asynchronous writes wait.
    const metadata = {
      ...source.metadata,
    };
    // Capture the session epoch before crossing an asynchronous boundary.
    const generation = epoch;
    // Keep this operation bound to its original account storage owner.
    const cache = recovery;
    operation.pending = operation.pending.then(async () => {
      if (generation !== epoch || !get(id)?.persisted || !cache) {
        return;
      }
      try {
        // Encoded result or disk-backed block retained only by this draft.
        const file = await cache.write(metadata, block);
        if (generation === epoch && file) {
          source.parts[index] = file;
        }
      } catch {
        if (generation === epoch) {
          storageFailed(id);
        }
      }
    });
  }

  /**
   * Pause capture and flush audio while retaining its draft.
   *
   * @description
   * Concurrent callers share the same stop promise. Video retains its encoder
   * while releasing source devices for later reacquisition.
   * @param id - Recording to pause.
   * @param interrupted - Whether source loss should show an interruption
   * notice.
   * @return Completion of the stop and checkpoint boundary.
   */
  async function pause(id: string, interrupted = false) {
    // Descriptor snapshot used for guards and destination metadata.
    const record = get(id);
    // Runtime owner whose native resources this operation may access.
    const operation = runtime.get(id);
    if (operation?.stopping) {
      return operation.stopping;
    }
    if (!(record && operation) || record.status !== "recording") {
      return;
    }
    patch(id, {
      status: "paused",
      level: 0,
      issue: interrupted ? "interrupted" : null,
    });
    if (activeId.value === id) {
      activeId.value = null;
      stopClock();
    }
    // Detach capture before awaiting its final flush to prevent reuse.
    const audio = operation.audio;
    operation.audio = null;
    // One shared completion boundary covers final PCM and disk writes.
    const stopping = (async () => {
      if (audio) {
        await audio.stop();
        operation.stream = null;
        await operation.pending;
        if (operation.source) {
          patch(id, {
            duration:
              operation.source.metadata.samples /
              operation.source.metadata.sampleRate,
          });
        }
      } else {
        operation.video?.pause();
      }
    })();
    operation.stopping = stopping;
    await stopping;
    if (operation.stopping === stopping) {
      operation.stopping = null;
    }
    if (interrupted && get(id)) {
      toast.show({
        description: $i18n.t("recordings.interrupted"),
        type: "info",
      });
    }
  }

  /**
   * Pause the recording currently holding the global capture slot.
   *
   * @return Completion of the active recording pause, if any.
   */
  async function pauseActive() {
    // Snapshot the active capture slot before awaiting pause.
    const id = activeId.value;
    if (id) {
      await pause(id);
    }
  }

  /**
   * Invalidate source setup that a new request supersedes.
   *
   * @description
   * Nonempty audio stays paused; empty pending captures are discarded. Late
   * browser grants must still be stopped by their awaiting handlers.
   */
  function cancelPendingRequests() {
    for (const record of records.value.filter(
      (entry) => entry.status === "requesting",
    )) {
      // Runtime owner whose native resources this operation may access.
      const operation = runtime.get(record.id);
      if (!operation) {
        continue;
      }
      operation.controller.abort();
      operation.controller = new AbortController();
      operation.busy = false;
      if (operation.source && operation.source.metadata.samples > 0) {
        patch(record.id, {
          status: "paused",
        });
      } else {
        discard(record.id);
      }
    }
  }

  /**
   * Attach a granted microphone stream to the audio worklet.
   *
   * @param id - Audio draft receiving captured PCM and meter updates.
   * @param stream - Granted microphone stream transferred to capture
   * ownership.
   * @param generation - Session epoch used to reject obsolete callbacks.
   * @param version - Source request version used to reject obsolete
   * activation.
   * @return Completion of setup or disposal of an obsolete capture.
   */
  async function beginAudio(
    id: string,
    stream: MediaStream,
    generation: number,
    version: number,
  ) {
    // Runtime owner whose native resources this operation may access.
    const operation = runtime.get(id);
    if (!operation?.source) {
      for (const track of stream.getTracks()) {
        track.stop();
      }
      return;
    }
    // Capture owns its encoder graph; obsolete results must be disposed.
    const capture = await startAudio(
      stream,
      operation.source.metadata.sampleRate,
      (block) => {
        if (generation === epoch) {
          append(id, block);
        }
      },
      (level) => {
        if (
          generation === epoch &&
          version === requestVersion &&
          get(id)?.status === "recording"
        ) {
          patch(id, {
            level,
          });
        }
      },
      () => {
        pause(id, true);
      },
      operation.controller.signal,
    );
    if (
      generation !== epoch ||
      version !== requestVersion ||
      get(id)?.status !== "requesting"
    ) {
      capture.dispose();
      if (generation === epoch && get(id)) {
        patch(id, {
          status: "paused",
        });
      }
      return;
    }
    operation.audio = capture;
    operation.stream = stream;
    patch(id, {
      status: "recording",
      issue: null,
    });
    activeId.value = id;
    startClock(id);
  }

  /**
   * Claim an audio draft and refresh a restored checkpoint.
   *
   * @description
   * When supported, the recovery owner holds a cross-tab lock until discard or
   * reset. Reading after claiming avoids overwriting a newer tab checkpoint.
   * @param id - Audio draft to claim.
   * @return Whether the same runtime still owns the claimed draft.
   */
  async function claimAudio(id: string) {
    // Runtime owner whose native resources this operation may access.
    const operation = runtime.get(id);
    // Keep this operation bound to its original account storage owner.
    const cache = recovery;
    if (!(operation?.source && cache && (await cache.claim(id)))) {
      return false;
    }
    if (!operation.claimed) {
      // PCM checkpoint and block references retained for continuation.
      const source = await cache.read(id);
      if (source && runtime.get(id) === operation) {
        operation.source = source;
        patch(id, {
          duration: source.metadata.samples / source.metadata.sampleRate,
          uploadId: source.metadata.uploadId,
        });
      }
      operation.claimed = true;
    }
    return runtime.get(id) === operation;
  }

  /**
   * Create a recording and request its browser capture source.
   *
   * @description
   * Display selection is requested before awaiting the previous pause so the
   * browser still sees the initiating user activation.
   * @param kind - Audio, camera photo, camera video or display capture.
   * @param noteId - Note receiving the eventual attachment.
   * @param spaceId - Current space used for the upload destination.
   * @param microphone - Whether video should include microphone audio.
   * @return Completion of permission handling and initial capture setup.
   */
  async function start(
    kind: RecordingKind,
    noteId: string,
    spaceId: string,
    microphone = kind === "video",
  ) {
    // Keep this operation bound to its original account storage owner.
    const cache = storage();
    if (!cache) {
      return;
    }
    if (!isCaptureSupported(kind)) {
      notify("unsupported");
      return;
    }
    // Capture the session epoch before crossing an asynchronous boundary.
    const generation = epoch;
    cancelPendingRequests();
    // Supersede earlier source requests within the same session.
    const version = ++requestVersion;
    // Begin pausing now but preserve user activation for source selection.
    const previous = pauseActive();
    // Browser-generated UUID also identifies persisted draft checkpoints.
    const id = createLocalId();
    // One ISO timestamp initializes creation and update metadata consistently.
    const now = new Date().toISOString();
    // Filesystem-friendly base name reused for the captured attachment.
    const name = `${kind}-${now.replaceAll(":", "-")}`;
    // Descriptor snapshot used for guards and destination metadata.
    const record: NoteRecording = {
      id,
      kind,
      name,
      duration: 0,
      issue: null,
      level: 0,
      microphone: kind === "audio" || microphone,
      persisted: kind === "audio",
      sourceAudio: false,
      status: "requesting",
      noteId,
      spaceId,
      uploadId: null,
      createdAt: now,
      updatedAt: now,
    };
    // Runtime owner whose native resources this operation may access.
    const operation: RecordingRuntime = {
      controller: new AbortController(),
      busy: false,
      claimed: true,
      stopping: null,
      source:
        kind === "audio"
          ? {
              metadata: {
                id,
                name: `${name}.wav`,
                sampleRate: 48_000,
                version: 1,
                chunks: 0,
                samples: 0,
                noteId,
                spaceId,
                uploadId: null,
                createdAt: now,
                updatedAt: now,
              },
              parts: [],
            }
          : null,
      pending: Promise.resolve(),
      audio: null,
      video: null,
      stream: null,
      file: null,
      url: null,
      startedAt: 0,
      elapsed: 0,
    };
    records.value = [
      ...records.value,
      record,
    ];
    runtime.set(id, operation);
    if (kind !== "audio") {
      openId.value = id;
    }
    // Locally owned grant is stopped on failure or handed to capture on success.
    let stream: MediaStream | null = null;
    try {
      // Display selection must be requested in the original click activation.
      // Request source access synchronously before the first await.
      const permission =
        kind === "screen"
          ? navigator.mediaDevices.getDisplayMedia({
              video: true,
              audio: true,
            })
          : navigator.mediaDevices.getUserMedia({
              audio: kind === "audio",
              video:
                kind === "audio"
                  ? false
                  : {
                      facingMode: "environment",
                    },
            });
      stream = await permission;
      await previous;
      if (generation !== epoch || version !== requestVersion || !get(id)) {
        for (const track of stream.getTracks()) {
          track.stop();
        }
        await discard(id);
        return;
      }
      operation.stream = stream;
      if (kind === "audio") {
        if (!(await cache.claim(id))) {
          throw new DOMException("Draft in use", "InvalidStateError");
        }
        if (operation.source) {
          // Checkpoint snapshot must not change while asynchronous writes wait.
          const metadata = {
            ...operation.source.metadata,
          };
          operation.pending = cache.write(metadata).then(
            () => undefined,
            () => {
              if (generation === epoch) {
                storageFailed(id);
              }
            },
          );
          await operation.pending;
        }
        await beginAudio(id, stream, generation, version);
      } else {
        liveStream.value = stream;
        patch(id, {
          status: "preparing",
          sourceAudio: kind === "screen" && stream.getAudioTracks().length > 0,
        });
        if (kind === "screen") {
          await recordVideo(id);
        }
      }
    } catch (error) {
      for (const track of stream?.getTracks() ?? []) {
        track.stop();
      }
      if (generation === epoch && get(id)) {
        if (version === requestVersion) {
          notify(errorIssue(error));
        }
        await discard(id);
      }
    }
  }

  /**
   * Start encoding a prepared camera or display stream.
   *
   * @param id - Prepared recording; microphone permission is requested if
   * enabled.
   * @return Completion of encoder setup and activation.
   */
  async function recordVideo(id: string) {
    // Descriptor snapshot used for guards and destination metadata.
    const record = get(id);
    // Runtime owner whose native resources this operation may access.
    const operation = runtime.get(id);
    if (!(record && operation?.stream) || record.status !== "preparing") {
      return;
    }
    // Capture the session epoch before crossing an asynchronous boundary.
    const generation = epoch;
    cancelPendingRequests();
    // Supersede earlier source requests within the same session.
    const version = ++requestVersion;
    patch(id, {
      status: "requesting",
    });
    // Optional separate microphone grant is released on failed or stale setup.
    let microphone: MediaStream | null = null;
    try {
      if (record.microphone) {
        microphone = await navigator.mediaDevices.getUserMedia({
          audio: true,
        });
      }
      if (generation !== epoch || !get(id)) {
        for (const track of microphone?.getTracks() ?? []) {
          track.stop();
        }
        return;
      }
      await pauseActive();
      // Capture owns its encoder graph; obsolete results must be disposed.
      const capture = await startVideo(
        operation.stream,
        microphone,
        () => {
          pause(id, true);
        },
        operation.controller.signal,
      );
      if (generation !== epoch || version !== requestVersion || !get(id)) {
        capture.dispose();
        if (generation === epoch) {
          await discard(id);
        }
        return;
      }
      operation.video = capture;
      patch(id, {
        status: "recording",
      });
      activeId.value = id;
      startClock(id);
    } catch (error) {
      for (const track of microphone?.getTracks() ?? []) {
        track.stop();
      }
      if (generation === epoch && version === requestVersion && get(id)) {
        notify(errorIssue(error));
        if (
          operation.stream
            ?.getVideoTracks()
            .some((track) => track.readyState === "live")
        ) {
          patch(id, {
            status: "preparing",
          });
        } else {
          await discard(id);
        }
      }
    }
  }

  /**
   * Reacquire a paused source and continue the same recording.
   *
   * @description
   * Restored audio is claimed before continuation. Video reuses its encoder
   * with newly granted source tracks; failed grants remain paused.
   * @param id - Paused recording that has not yet been handed to uploads.
   * @return Completion of source acquisition or cleanup after failure.
   */
  async function resume(id: string) {
    // Descriptor snapshot used for guards and destination metadata.
    const record = get(id);
    // Runtime owner whose native resources this operation may access.
    const operation = runtime.get(id);
    if (
      !(record && operation) ||
      operation.busy ||
      record.status !== "paused" ||
      record.uploadId
    ) {
      return;
    }
    operation.busy = true;
    // Capture the session epoch before crossing an asynchronous boundary.
    const generation = epoch;
    cancelPendingRequests();
    // Supersede earlier source requests within the same session.
    const version = ++requestVersion;
    // Locally owned grant is stopped on failure or handed to capture on success.
    let stream: MediaStream | null = null;
    // Optional separate microphone grant is released on failed or stale setup.
    let microphone: MediaStream | null = null;
    try {
      // Display selection must retain the activation of this user click.
      // Request source access synchronously before the first await.
      const permission =
        record.kind === "screen"
          ? navigator.mediaDevices.getDisplayMedia({
              video: true,
              audio: true,
            })
          : navigator.mediaDevices.getUserMedia({
              audio: record.kind === "audio" || record.microphone,
              video: record.kind !== "audio",
            });
      patch(id, {
        status: "requesting",
      });
      stream = await permission;
      await operation.stopping;
      await pauseActive();
      if (generation !== epoch || version !== requestVersion || !get(id)) {
        return;
      }
      if (record.kind === "audio") {
        if (!(await claimAudio(id))) {
          notify("busy");
          patch(id, {
            status: "paused",
          });
          return;
        }
        if (get(id)?.uploadId) {
          patch(id, {
            status: "paused",
          });
          return;
        }
        await beginAudio(id, stream, generation, version);
        stream = null;
      } else {
        if (record.kind === "screen" && record.microphone) {
          microphone = await navigator.mediaDevices.getUserMedia({
            audio: true,
          });
        }
        if (generation !== epoch || version !== requestVersion || !get(id)) {
          return;
        }
        // Capture owns its encoder graph; obsolete results must be disposed.
        const capture = operation.video;
        if (!capture) {
          throw new Error("Recording source unavailable");
        }
        await capture.replaceSource(stream, microphone);
        if (generation !== epoch || version !== requestVersion || !get(id)) {
          capture.dispose();
          return;
        }
        await capture.resume();
        operation.stream = stream;
        patch(id, {
          status: "recording",
          issue: null,
          sourceAudio:
            record.kind === "screen" && stream.getAudioTracks().length > 0,
        });
        activeId.value = id;
        openId.value = id;
        liveStream.value = stream;
        stream = null;
        microphone = null;
        startClock(id);
      }
    } catch (error) {
      if (generation === epoch && version === requestVersion && get(id)) {
        patch(id, {
          status: "paused",
        });
        notify(errorIssue(error));
      }
    } finally {
      for (const track of [
        ...(stream?.getTracks() ?? []),
        ...(microphone?.getTracks() ?? []),
      ]) {
        track.stop();
      }
      if (version === requestVersion) {
        operation.busy = false;
      }
    }
  }

  /**
   * Borrow a captured photo for local image actions without transferring ownership.
   *
   * @param id - Photo currently available in preview.
   * @return Immutable source blob, or null when this photo is no longer reviewed.
   */
  function getPhoto(id: string): Blob | null {
    const record = get(id);
    return record?.kind === "photo" && record.status === "preview"
      ? (runtime.get(id)?.file ?? null)
      : null;
  }

  /**
   * Expose the captured result through a store-owned object URL.
   *
   * @param id - Photo or finalized video with a retained media blob.
   * @description
   * The transition is synchronous; encoding must already be complete.
   */
  function showPreview(id: string) {
    // Runtime owner whose native resources this operation may access.
    const operation = runtime.get(id);
    if (!operation?.file) {
      return;
    }
    if (!operation.url) {
      operation.url = URL.createObjectURL(operation.file);
    }
    openId.value = id;
    previewUrl.value = operation.url;
    liveStream.value = null;
    patch(id, {
      status: "preview",
    });
  }

  /**
   * Encode the current camera frame as a JPEG and release the camera.
   *
   * @param id - Prepared photo recording.
   * @param video - Live preview element with decoded intrinsic frame
   * dimensions.
   * @return Completion of JPEG encoding and preview activation.
   */
  async function takePhoto(id: string, video: HTMLVideoElement) {
    if (
      !(video.videoWidth && video.videoHeight) ||
      get(id)?.status !== "preparing"
    ) {
      return;
    }
    // Capture the session epoch before crossing an asynchronous boundary.
    const generation = epoch;
    // Temporary frame buffer; its backing pixels are released after encoding.
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext("2d")?.drawImage(video, 0, 0);
    patch(id, {
      status: "requesting",
    });
    // Encoded result or disk-backed block retained only by this draft.
    const file = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/jpeg", 0.92),
    );
    canvas.width = 0;
    canvas.height = 0;
    // Runtime owner whose native resources this operation may access.
    const operation = runtime.get(id);
    if (generation !== epoch || !operation) {
      return;
    }
    if (!file) {
      patch(id, {
        status: "preparing",
      });
      notify("failed");
      return;
    }
    operation.file = file;
    for (const track of operation.stream?.getTracks() ?? []) {
      track.stop();
    }
    operation.stream = null;
    showPreview(id);
  }

  /**
   * Finalize video or display capture and open its preview.
   *
   * @param id - Recording or paused video whose encoder should be
   * stopped.
   * @return Completion of encoding or a recoverable failure transition.
   */
  async function finish(id: string) {
    // Descriptor snapshot used for guards and destination metadata.
    const record = get(id);
    // Runtime owner whose native resources this operation may access.
    const operation = runtime.get(id);
    if (
      !(record && operation) ||
      operation.busy ||
      ![
        "recording",
        "paused",
      ].includes(record.status)
    ) {
      return;
    }
    operation.busy = true;
    // Capture the session epoch before crossing an asynchronous boundary.
    const generation = epoch;
    try {
      await pause(id);
      patch(id, {
        status: "finalizing",
      });
      if (operation.video) {
        operation.file = await operation.video.stop();
        operation.video = null;
        operation.stream = null;
      }
      if (generation === epoch && get(id)) {
        showPreview(id);
      }
    } catch {
      if (generation === epoch && get(id)) {
        patch(id, {
          status: "paused",
          issue: "failed",
        });
        notify("failed");
      }
    } finally {
      operation.busy = false;
    }
  }

  /**
   * Hand a captured result to the authenticated upload queue.
   *
   * @description
   * Audio checkpoints persist the stable upload identifier before enqueueing.
   * Local source data remains until upload completion or explicit discard.
   * @param id - Audio draft or reviewed photo/video to attach.
   * @param reviewedPhoto - Applied editor result for a photo preview.
   * @return Completion of upload queue handoff, not necessarily
   * publication.
   */
  async function send(id: string, reviewedPhoto?: Blob) {
    // Descriptor snapshot used for guards and destination metadata.
    const record = get(id);
    // Runtime owner whose native resources this operation may access.
    const operation = runtime.get(id);
    if (
      !(record && operation) ||
      requests.isBlocked ||
      operation.busy ||
      [
        "sending",
        "requesting",
      ].includes(record.status)
    ) {
      return;
    }
    operation.busy = true;
    // Keep this operation bound to its original account storage owner.
    const cache = recovery;
    if (operation.source && !(await claimAudio(id))) {
      notify("busy");
      operation.busy = false;
      return;
    }
    // Capture the session epoch before crossing an asynchronous boundary.
    const generation = epoch;
    await pause(id);
    await operation.pending;
    // Upload source is built only after capture and checkpoint writes settle.
    let file: File;
    if (operation.source) {
      if (operation.source.metadata.samples === 0) {
        operation.busy = false;
        return;
      }
      file = createWave(
        operation.source.parts,
        operation.source.metadata.sampleRate,
        operation.source.metadata.name,
      );
    } else if (operation.file) {
      if (
        record.kind === "photo" &&
        record.status === "preview" &&
        reviewedPhoto
      ) {
        operation.file = reviewedPhoto;
        if (operation.url) {
          URL.revokeObjectURL(operation.url);
          operation.url = null;
        }
      }
      // Choose a file extension matching the actual encoded media type.
      const extension =
        operation.file.type === "image/png"
          ? "png"
          : operation.file.type.startsWith("image/")
            ? "jpg"
            : operation.file.type.includes("mp4")
              ? "mp4"
              : "webm";
      file = new File(
        [
          operation.file,
        ],
        operation.file instanceof File && operation.file.name.includes(".")
          ? operation.file.name
          : `${record.name}.${extension}`,
        {
          type: operation.file.type.split(";")[0] || "application/octet-stream",
        },
      );
    } else {
      operation.busy = false;
      return;
    }
    patch(id, {
      status: "sending",
    });
    // Stable handoff identifier survives reloads and prevents duplicate uploads.
    const uploadId = get(id)?.uploadId ?? id;
    if (operation.source) {
      operation.source.metadata = {
        ...operation.source.metadata,
        uploadId,
        spaceId: record.spaceId,
      };
      // Checkpoint snapshot must not change while asynchronous writes wait.
      const metadata = {
        ...operation.source.metadata,
      };
      operation.pending = operation.pending.then(async () => {
        if (generation !== epoch || !get(id)?.persisted) {
          return;
        }
        try {
          await cache?.write(metadata);
        } catch {
          if (generation === epoch) {
            storageFailed(id);
          }
        }
      });
      await operation.pending;
    }
    if (generation !== epoch || !get(id)) {
      return;
    }
    patch(id, {
      uploadId,
    });
    try {
      await uploads.enqueue(
        [
          file,
        ],
        createUploadTarget({
          noteId: record.noteId,
          spaceId: record.spaceId,
        }),
        [
          uploadId,
        ],
      );
      if (generation === epoch) {
        if (openId.value === id) {
          openId.value = null;
          previewUrl.value = null;
          liveStream.value = null;
        }
        // Current upload state determines whether source retention is still needed.
        const task = uploads.tasks.find((entry) => entry.id === uploadId);
        if (task?.status === "complete") {
          // A repeated handoff may reuse a task without another queue update.
          await discard(id);
        } else if (
          !task ||
          task.status === "expired" ||
          task.status === "error"
        ) {
          patch(id, {
            status: record.kind === "audio" ? "paused" : "preview",
            issue: "failed",
          });
        }
      }
    } catch {
      if (generation === epoch) {
        patch(id, {
          status: record.kind === "audio" ? "paused" : "preview",
          issue: "failed",
        });
        notify("failed");
      }
    } finally {
      operation.busy = false;
    }
  }

  /**
   * Release recording resources and remove its durable audio draft.
   *
   * @description
   * Wait for checkpoint writes before deleting storage so a late write cannot
   * recreate the deleted draft. Respect uploads that cannot yet cancel.
   * @param id - Local recording to remove.
   * @param destinationDeleted - Whether confirmed note deletion permits
   * local cleanup even if its upload still has a finalization task.
   * @return Completion of resource release and draft removal when
   * permitted.
   */
  async function discard(id: string, destinationDeleted = false) {
    // Runtime owner whose native resources this operation may access.
    const operation = runtime.get(id);
    if (!operation) {
      return;
    }
    // Keep this operation bound to its original account storage owner.
    const cache = recovery;
    // Descriptor snapshot used for guards and destination metadata.
    const record = get(id);
    if (operation.source && !(await claimAudio(id))) {
      notify("busy");
      return;
    }
    if (record?.uploadId) {
      // Current upload state determines whether source retention is still needed.
      const task = uploads.tasks.find((entry) => entry.id === record.uploadId);
      if (task && task.status !== "complete") {
        await uploads.cancel(task.id);
        if (
          !destinationDeleted &&
          uploads.tasks.some((entry) => entry.id === task.id)
        ) {
          return;
        }
      }
    }
    if (activeId.value === id) {
      activeId.value = null;
      stopClock();
    }
    operation.controller.abort();
    operation.audio?.dispose();
    operation.video?.dispose();
    for (const track of operation.stream?.getTracks() ?? []) {
      track.stop();
    }
    if (operation.url) {
      URL.revokeObjectURL(operation.url);
    }
    runtime.delete(id);
    records.value = records.value.filter((entry) => entry.id !== id);
    if (openId.value === id) {
      openId.value = null;
      liveStream.value = null;
      previewUrl.value = null;
    }
    // Finish earlier writes before removal so they cannot resurrect the draft.
    await operation.pending;
    await cache?.remove(id);
    cache?.release(id);
  }

  /**
   * Pause or discard transient capture work when leaving a note.
   *
   * @description
   * Recorded audio remains available as a paused draft; unused camera previews
   * are discarded and the note capture dialog is closed.
   * @param noteId - Note whose capture UI is leaving the screen.
   * @return Completion of its recording pause or discard operations.
   */
  async function leaveNote(noteId: string) {
    await Promise.all(
      records.value
        .filter((entry) => entry.noteId === noteId)
        .map(async (record) => {
          if (record.status === "requesting") {
            requestVersion++;
            if (runtime.get(record.id)?.source?.metadata.samples) {
              patch(record.id, {
                status: "paused",
              });
            } else {
              await discard(record.id);
            }
          } else if (
            record.status === "preparing" &&
            !runtime.get(record.id)?.file
          ) {
            await discard(record.id);
          } else {
            await pause(record.id);
          }
        }),
    );
    if (current.value?.noteId === noteId) {
      openId.value = null;
      liveStream.value = null;
      previewUrl.value = null;
    }
  }

  /**
   * Replace a prepared camera preview with a selected device.
   *
   * @param id - Prepared recording whose camera can still change.
   * @param deviceId - Browser device identifier selected by the user.
   * @return Completion of device acquisition and old stream release.
   */
  async function switchCamera(id: string, deviceId: string) {
    // Descriptor snapshot used for guards and destination metadata.
    const record = get(id);
    // Runtime owner whose native resources this operation may access.
    const operation = runtime.get(id);
    if (!(record && operation) || record.status !== "preparing") {
      return;
    }
    // Capture the session epoch before crossing an asynchronous boundary.
    const generation = epoch;
    patch(id, {
      status: "requesting",
    });
    try {
      // New device grant remains locally owned until accepted below.
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          deviceId: {
            exact: deviceId,
          },
        },
        audio: false,
      });
      if (generation !== epoch || !get(id)) {
        for (const track of stream.getTracks()) {
          track.stop();
        }
        return;
      }
      for (const track of operation.stream?.getTracks() ?? []) {
        track.stop();
      }
      operation.stream = stream;
      liveStream.value = stream;
      patch(id, {
        status: "preparing",
      });
    } catch (error) {
      if (generation === epoch) {
        patch(id, {
          status: "preparing",
        });
        notify(errorIssue(error));
      }
    }
  }

  /**
   * Pause active audio when the user begins working in another note.
   *
   * @param noteId - Note receiving user focus.
   */
  function focusNote(noteId: string) {
    // Snapshot the single active recording before changing note focus.
    const active = activeId.value ? get(activeId.value) : null;
    if (active?.kind === "audio" && active.noteId !== noteId) {
      pause(active.id);
    }
  }

  /**
   * Update the microphone preference before capture or resumption.
   *
   * @param id - Prepared or paused recording.
   * @param microphone - Whether the next source acquisition includes a
   * microphone.
   */
  function setMicrophone(id: string, microphone: boolean) {
    // Descriptor snapshot used for guards and destination metadata.
    const record = get(id);
    if (
      record &&
      [
        "preparing",
        "paused",
      ].includes(record.status)
    ) {
      patch(id, {
        microphone,
      });
    }
  }

  /**
   * Follow a successfully moved note with its pending recordings.
   *
   * @description
   * The latest space is copied into subsequent audio checkpoints and upload
   * handoff metadata.
   * @param noteId - Moved note identifier.
   * @param spaceId - New destination space identifier.
   */
  function updateDestination(noteId: string, spaceId: string) {
    for (const record of records.value) {
      if (record.noteId === noteId && record.spaceId !== spaceId) {
        patch(record.id, {
          spaceId,
        });
      }
    }
  }

  /**
   * Load account audio checkpoints without activating capture hardware.
   *
   * @description
   * Concurrent restore callers share one promise. Existing records are retained
   * and obsolete session results are ignored.
   * @return Completion of checkpoint enumeration and paused descriptor
   * creation.
   */
  function restore() {
    // Resolve account changes before reusing any in-flight recovery operation.
    const cache = storage();
    if (!cache) {
      return Promise.resolve();
    }
    if (restoring) {
      return restoring;
    }
    // Capture the session epoch before crossing an asynchronous boundary.
    const generation = epoch;
    // Shared restore operation remains identifiable until its own completion.
    const pending = (async () => {
      // Only readable local checkpoints become paused audio drafts.
      const entries = await cache.list().catch(() => []);
      if (generation !== epoch) {
        return;
      }
      for (const source of entries) {
        // Checkpoint snapshot must not change while asynchronous writes wait.
        const metadata = source.metadata;
        if (get(metadata.id)) {
          continue;
        }
        runtime.set(metadata.id, {
          controller: new AbortController(),
          busy: false,
          claimed: false,
          stopping: null,
          source,
          pending: Promise.resolve(),
          audio: null,
          video: null,
          stream: null,
          file: null,
          url: null,
          startedAt: 0,
          elapsed: 0,
        });
        records.value = [
          ...records.value,
          {
            id: metadata.id,
            kind: "audio",
            name: metadata.name,
            duration: metadata.samples / metadata.sampleRate,
            issue: null,
            level: 0,
            microphone: true,
            persisted: true,
            sourceAudio: false,
            status: "paused",
            noteId: metadata.noteId,
            spaceId: metadata.spaceId,
            uploadId: metadata.uploadId,
            createdAt: metadata.createdAt,
            updatedAt: metadata.updatedAt,
          },
        ];
      }
    })();
    restoring = pending;
    pending.finally(() => {
      if (restoring === pending) {
        restoring = null;
      }
    });
    return pending;
  }

  /**
   * Release all session resources while preserving durable checkpoints.
   *
   * @description
   * Advance epochs before disposal so late permission, capture and storage
   * results cannot restore private state into a new session.
   */
  function reset() {
    epoch++;
    requestVersion++;
    stopClock();
    recovery?.close();
    recovery = null;
    owner = null;
    restoring = null;
    for (const operation of runtime.values()) {
      operation.controller.abort();
      operation.audio?.dispose();
      operation.video?.dispose();
      for (const track of operation.stream?.getTracks() ?? []) {
        track.stop();
      }
      if (operation.url) {
        URL.revokeObjectURL(operation.url);
      }
    }
    runtime.clear();
    records.value = [];
    activeId.value = null;
    openId.value = null;
    liveStream.value = null;
    previewUrl.value = null;
  }

  // Keep sources until publication completes; failed transfers remain retryable.
  watch(
    () => uploads.tasks,
    (tasks) => {
      for (const record of records.value) {
        if (!record.uploadId) {
          continue;
        }
        // Current upload state determines whether source retention is still needed.
        const task = tasks.find((entry) => entry.id === record.uploadId);
        if (task?.status === "complete") {
          discard(record.id);
        } else if (task?.status === "error" || task?.status === "expired") {
          patch(record.id, {
            status: record.kind === "audio" ? "paused" : "preview",
            issue: "failed",
          });
        } else if (!task && record.status === "sending") {
          patch(record.id, {
            status: record.kind === "audio" ? "paused" : "preview",
            issue: "failed",
          });
        }
      }
    },
  );
  // Synchronous session blocking disposes hardware before late results can run.
  watch(
    () => requests.isBlocked,
    (blocked) => {
      if (blocked) {
        reset();
      } else {
        restore();
      }
    },
    {
      flush: "sync",
    },
  );

  onScopeDispose(reset);

  // Store scope owns this subscription and unsubscribes on disposal.
  const stopNoteActions = notes.$onAction((action) => {
    // Capture the session epoch before crossing an asynchronous boundary.
    const generation = epoch;
    if (action.name === "remove") {
      // Keep the deleted note destination for its successful action callback.
      const noteId = action.args[1];
      action.after((result) => {
        if (result.ok && generation === epoch) {
          for (const record of records.value.filter(
            (entry) => entry.noteId === noteId,
          )) {
            discard(record.id, true);
          }
        }
      });
    } else if (action.name === "removeMany") {
      // Capture successfully deleted note destinations for deferred cleanup.
      const noteIds = action.args[1];
      action.after((result) => {
        if (result.ok && generation === epoch) {
          for (const record of records.value.filter((entry) =>
            noteIds.includes(entry.noteId),
          )) {
            discard(record.id, true);
          }
        }
      });
    } else if (action.name === "removeAll") {
      // Capture the cleared space before the asynchronous action completes.
      const spaceId = action.args[0];
      action.after((result) => {
        if (result.ok && generation === epoch) {
          for (const record of records.value.filter(
            (entry) => entry.spaceId === spaceId,
          )) {
            discard(record.id, true);
          }
        }
      });
    } else if (action.name === "move") {
      action.after((result) => {
        if (result.ok && generation === epoch) {
          updateDestination(result.data.id, result.data.spaceId);
        }
      });
    } else if (action.name === "moveMany") {
      action.after((result) => {
        if (result.ok && generation === epoch) {
          for (const note of result.data) {
            updateDestination(note.id, note.spaceId);
          }
        }
      });
    }
  });
  onScopeDispose(stopNoteActions);

  if (import.meta.client) {
    // Warn only for results without durable audio recovery on this device.
    useEventListener("beforeunload", (event: BeforeUnloadEvent) => {
      if (
        records.value.some(
          (record) => record.kind !== "audio" || !record.persisted,
        )
      ) {
        event.preventDefault();
        event.returnValue = "";
      }
    });
  }

  return {
    records,
    current,
    openId,
    liveStream,
    previewUrl,
    activeId,
    start,
    pause,
    pauseActive,
    resume,
    recordVideo,
    takePhoto,
    finish,
    showPreview,
    getPhoto,
    send,
    discard,
    restore,
    reset,
    leaveNote,
    switchCamera,
    focusNote,
    updateDestination,
    setMicrophone,
  };
});

export default useRecordingsStore;
