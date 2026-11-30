/**
 * Notes capture orchestration and session boundaries.
 *
 * @module-tag space/notes
 * @module-tag files
 */
import { createPinia, disposePinia, type Pinia, setActivePinia } from "pinia";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { nextTick, reactive } from "vue";

import type {
  AudioCapture,
  AudioDraftSource,
} from "~~/app/types/spaces/values/notes/recordings.js";

import useRequestsStore from "~~/app/stores/requests.js";
import useRecordingsStore from "~~/app/stores/spaces/values/notes/recordings/index.js";

const mocks = vi.hoisted(() => ({
  user: {
    value: {
      id: "account-a",
    },
  },
  list: vi.fn(),
  read: vi.fn(),
  write: vi.fn(),
  claim: vi.fn(),
  close: vi.fn(),
  remove: vi.fn(),
  release: vi.fn(),
  audio: vi.fn(),
  video: vi.fn(),
  getUserMedia: vi.fn(),
  getDisplayMedia: vi.fn(),
  toast: vi.fn(),
  unsubscribe: vi.fn(),
  subscribe: vi.fn(),
  uploads: {
    tasks: [] as {
      id: string;
      status: string;
    }[],
    enqueue: vi.fn(),
    cancel: vi.fn(),
  },
}));
vi.mock("#imports", () => ({
  useUserSession: () => ({
    user: mocks.user,
  }),
  useNuxtApp: () => ({
    $i18n: {
      t: (key: string) => key,
    },
  }),
  useEventListener: vi.fn(),
}));
vi.mock("~~/app/composables/useToast.js", () => ({
  default: () => ({
    show: mocks.toast,
  }),
}));
vi.mock("~~/app/stores/uploads/index.js", () => ({
  default: () => mocks.uploads,
}));
vi.mock("~~/app/stores/spaces/values/notes/index.js", () => ({
  default: () => ({
    $onAction: mocks.subscribe,
  }),
}));
vi.mock(
  "~~/app/utils/spaces/values/notes/recordings/recovery/index.js",
  () => ({
    default: () => ({
      list: mocks.list,
      read: mocks.read,
      write: mocks.write,
      claim: mocks.claim,
      close: mocks.close,
      remove: mocks.remove,
      release: mocks.release,
    }),
  }),
);
vi.mock("~~/app/utils/spaces/values/notes/recordings/startAudio.js", () => ({
  default: mocks.audio,
}));
vi.mock("~~/app/utils/spaces/values/notes/recordings/startVideo.js", () => ({
  default: mocks.video,
}));

class Track extends EventTarget {
  stop = vi.fn();
  getSettings = () => ({
    deviceId: "camera-a",
    width: 640,
    height: 480,
  });
}
function __stream(audio = true) {
  const track = new Track();
  return {
    track,
    stream: {
      getTracks: () => [
        track,
      ],
      getAudioTracks: () =>
        audio
          ? [
              track,
            ]
          : [],
      getVideoTracks: () =>
        audio
          ? []
          : [
              track,
            ],
    } as unknown as MediaStream,
  };
}
let pinia: Pinia;
let store: ReturnType<typeof useRecordingsStore>;
let capture: AudioCapture;
let block: (value: Blob) => void;
let level: (value: number) => void;
let interrupt: () => void;
const NOTE = "11111111-1111-4111-8111-111111111111";
const SPACE = "22222222-2222-4222-8222-222222222222";
const DRAFT = "33333333-3333-4333-8333-333333333333";
function __saved(uploadId: string | null = null): AudioDraftSource {
  return {
    metadata: {
      id: DRAFT,
      version: 1,
      name: "restored.wav",
      chunks: 1,
      samples: 48_000,
      sampleRate: 48_000,
      spaceId: SPACE,
      noteId: NOTE,
      uploadId,
      createdAt: "2026-11-30T00:00:00.000Z",
      updatedAt: "2026-11-30T00:00:00.000Z",
    },
    parts: [
      new Blob([
        new ArrayBuffer(96_000),
      ]),
    ],
  };
}

beforeEach(() => {
  vi.resetAllMocks();
  pinia = createPinia();
  setActivePinia(pinia);
  mocks.user.value = {
    id: "account-a",
  };
  mocks.uploads = reactive({
    ...mocks.uploads,
    tasks: [],
  });
  mocks.list.mockResolvedValue([]);
  mocks.read.mockResolvedValue(null);
  mocks.write.mockResolvedValue(null);
  mocks.claim.mockResolvedValue(true);
  mocks.subscribe.mockReturnValue(mocks.unsubscribe);
  mocks.getUserMedia.mockImplementation(() =>
    Promise.resolve(__stream().stream),
  );
  mocks.uploads.enqueue.mockImplementation(
    (_files: File[], _target: unknown, ids: string[]) =>
      Promise.resolve().then(() => {
        mocks.uploads.tasks = ids.map((id) => ({
          id,
          status: "queued",
        }));
      }),
  );
  mocks.audio.mockImplementation(
    (_stream, _rate, onBlock, onLevel, onInterruption) =>
      Promise.resolve().then(() => {
        block = onBlock;
        level = onLevel;
        interrupt = onInterruption;
        capture = {
          stop: vi.fn(() => Promise.resolve(undefined)),
          dispose: vi.fn(),
        };
        return capture;
      }),
  );
  vi.stubGlobal("navigator", {
    mediaDevices: {
      getUserMedia: mocks.getUserMedia,
      getDisplayMedia: mocks.getDisplayMedia,
    },
  });
  vi.stubGlobal("AudioContext", class {});
  vi.stubGlobal("AudioWorkletNode", class {});
  vi.stubGlobal(
    "HTMLCanvasElement",
    class {
      captureStream() {
        /* Feature detection only; video encoding is mocked separately. */
      }
    },
  );
  vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:photo");
  vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => undefined);
  store = useRecordingsStore();
});
afterEach(() => {
  disposePinia(pinia);
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe("recording owner", () => {
  it("pauses the previous capture, retains multiple drafts, and sends a playable WAVE with a stable ID", async () => {
    await store.start("audio", NOTE, SPACE);
    const first = store.records[0];
    expect(first?.status).toBe("recording");
    const firstCapture = capture;
    block(
      new Blob([
        new ArrayBuffer(96_000),
      ]),
    );
    level(0.7);
    expect(store.records[0]?.level).toBe(0.7);
    await store.start("audio", "another-note", SPACE);
    expect(firstCapture.stop).toHaveBeenCalledOnce();
    expect(store.records[0]?.status).toBe("paused");
    expect(store.records[0]?.level).toBe(0);
    expect(store.records).toHaveLength(2);
    await store.send(first?.id ?? "");
    const file = mocks.uploads.enqueue.mock.calls[0]?.[0][0] as File;
    expect(file.type).toBe("audio/wav");
    expect(file.size).toBe(96_044);
    expect(new TextDecoder().decode(await file.slice(0, 4).arrayBuffer())).toBe(
      "RIFF",
    );
    expect(mocks.uploads.enqueue.mock.calls[0]?.[2]).toEqual([
      first?.id,
    ]);
    expect(mocks.remove).not.toHaveBeenCalled();
    mocks.uploads.tasks = [
      {
        id: first?.id ?? "",
        status: "complete",
      },
    ];
    await vi.waitFor(() =>
      expect(store.records.some((record) => record.id === first?.id)).toBe(
        false,
      ),
    );
    expect(mocks.remove).toHaveBeenCalledWith(first?.id);
  });

  it("pauses on interruption and leaving a note without resuming by itself", async () => {
    await store.start("audio", NOTE, SPACE);
    block(
      new Blob([
        new ArrayBuffer(96_000),
      ]),
    );
    interrupt();
    await nextTick();
    await vi.waitFor(() => expect(store.records[0]?.duration).toBe(1));
    expect(store.records[0]).toMatchObject({
      status: "paused",
      issue: "interrupted",
    });
    await store.resume(store.records[0]?.id ?? "");
    expect(store.records[0]?.status).toBe("recording");
    await store.leaveNote(NOTE);
    expect(store.records[0]?.status).toBe("paused");
    expect(store.records).toHaveLength(1);
  });

  it("marks storage failure once while retaining audio for sending", async () => {
    mocks.write.mockRejectedValue(new Error("No storage"));
    await store.start("audio", NOTE, SPACE);
    expect(store.records[0]?.persisted).toBe(false);
    block(
      new Blob([
        new ArrayBuffer(4),
      ]),
    );
    await store.send(store.records[0]?.id ?? "");
    expect(mocks.uploads.enqueue).toHaveBeenCalledOnce();
    expect(
      mocks.toast.mock.calls.filter((call) => call[0].type === "warning"),
    ).toHaveLength(1);
  });

  it("stops a late permission grant after session reset and never restores its descriptor", async () => {
    let grant: ((stream: MediaStream) => void) | undefined;
    mocks.getUserMedia.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          grant = resolve;
        }),
    );
    const pending = store.start("audio", NOTE, SPACE);
    useRequestsStore().stop();
    const late = __stream();
    grant?.(late.stream);
    await pending;
    expect(store.records).toEqual([]);
    expect(late.track.stop).toHaveBeenCalledOnce();
    expect(mocks.audio).not.toHaveBeenCalled();
    expect(mocks.toast).not.toHaveBeenCalled();
  });

  it("disposes a capture whose setup finishes after reset and ignores its callbacks", async () => {
    let ready: ((value: AudioCapture) => void) | undefined;
    mocks.audio.mockImplementationOnce((_stream, _rate, onBlock, onLevel) => {
      block = onBlock;
      level = onLevel;
      return new Promise((resolve) => {
        ready = resolve;
      });
    });
    const pending = store.start("audio", NOTE, SPACE);
    await vi.waitFor(() => expect(mocks.audio).toHaveBeenCalledOnce());
    store.reset();
    const dispose = vi.fn();
    ready?.({
      stop: vi.fn(),
      dispose,
    });
    await pending;
    block(
      new Blob([
        new ArrayBuffer(4),
      ]),
    );
    level(1);
    expect(dispose).toHaveBeenCalledOnce();
    expect(store.records).toEqual([]);
  });

  it("restores without permissions, respects a busy lock and retries the same upload ID", async () => {
    const source = __saved(DRAFT);
    mocks.list.mockResolvedValue([
      source,
    ]);
    mocks.read.mockResolvedValue(source);
    await Promise.all([
      store.restore(),
      store.restore(),
    ]);
    expect(mocks.list).toHaveBeenCalledOnce();
    expect(mocks.getUserMedia).not.toHaveBeenCalled();
    expect(store.records[0]).toMatchObject({
      status: "paused",
      duration: 1,
    });
    mocks.claim.mockResolvedValueOnce(false);
    await store.send(DRAFT);
    expect(mocks.uploads.enqueue).not.toHaveBeenCalled();
    mocks.uploads.enqueue.mockRejectedValueOnce(new Error("Offline"));
    await store.send(DRAFT);
    expect(store.records[0]?.issue).toBe("failed");
    await store.send(DRAFT);
    expect(mocks.uploads.enqueue.mock.calls.map((call) => call[2])).toEqual([
      [
        DRAFT,
      ],
      [
        DRAFT,
      ],
    ]);
    expect(mocks.remove).not.toHaveBeenCalled();
  });

  it("releases a restored source when its stable handoff already completed", async () => {
    const source = __saved(DRAFT);
    mocks.uploads.tasks = [
      {
        id: DRAFT,
        status: "complete",
      },
    ];
    await nextTick();
    mocks.list.mockResolvedValue([
      source,
    ]);
    mocks.read.mockResolvedValue(source);
    mocks.uploads.enqueue.mockResolvedValue(undefined);
    await store.restore();
    await store.send(DRAFT);
    expect(store.records).toEqual([]);
    expect(mocks.remove).toHaveBeenCalledWith(DRAFT);
    expect(mocks.uploads.cancel).not.toHaveBeenCalled();
  });

  it("isolates a new account while the previous account's recovery is still pending", async () => {
    const previous = Promise.withResolvers<AudioDraftSource[]>();
    mocks.list.mockReturnValueOnce(previous.promise);
    const restoring = store.restore();
    mocks.user.value = {
      id: "account-b",
    };
    const nextRestore = store.restore();
    expect(mocks.close).toHaveBeenCalled();
    expect(mocks.list).toHaveBeenCalledTimes(2);
    previous.resolve([
      __saved(),
    ]);
    await Promise.all([
      restoring,
      nextRestore,
    ]);
    expect(store.records).toEqual([]);
    expect(mocks.getUserMedia).not.toHaveBeenCalled();
  });

  it("rejects a restore that completes after reset", async () => {
    let finish: ((value: AudioDraftSource[]) => void) | undefined;
    mocks.list.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          finish = resolve;
        }),
    );
    const restoring = store.restore();
    store.reset();
    finish?.([
      __saved(),
    ]);
    await restoring;
    expect(store.records).toEqual([]);
  });

  it("updates a moved draft destination, and deletion waits for pending writes", async () => {
    await store.start("audio", NOTE, SPACE);
    const id = store.records[0]?.id ?? "";
    store.updateDestination(NOTE, "new-space");
    expect(store.records[0]?.spaceId).toBe("new-space");
    let finish: (() => void) | undefined;
    mocks.write.mockImplementationOnce(
      () =>
        new Promise<void>((resolve) => {
          finish = resolve;
        }),
    );
    block(
      new Blob([
        new ArrayBuffer(4),
      ]),
    );
    await vi.waitFor(() => expect(mocks.write).toHaveBeenCalledTimes(2));
    const deleting = store.discard(id);
    await nextTick();
    expect(mocks.remove).not.toHaveBeenCalled();
    finish?.();
    await deleting;
    expect(mocks.remove).toHaveBeenCalledWith(id);
    expect(store.records).toEqual([]);
  });

  it("keeps photo bytes available only in preview and releases the preview URL", async () => {
    const camera = __stream(false);
    mocks.getUserMedia.mockResolvedValueOnce(camera.stream);
    vi.stubGlobal("document", {
      createElement: () => ({
        width: 0,
        height: 0,
        getContext: () => ({
          drawImage: vi.fn(),
        }),
        toBlob: (callback: BlobCallback) =>
          callback(
            new Blob(
              [
                "photo",
              ],
              {
                type: "image/jpeg",
              },
            ),
          ),
      }),
    });
    await store.start("photo", NOTE, SPACE);
    const id = store.records[0]?.id ?? "";
    expect(store.getPhoto(id)).toBeNull();
    await store.takePhoto(id, {
      videoWidth: 640,
      videoHeight: 480,
    } as HTMLVideoElement);
    expect(store.records[0]?.status).toBe("preview");
    expect(store.getPhoto(id)?.type).toBe("image/jpeg");
    store.focusNote(NOTE);
    await store.discard(id);
    expect(store.getPhoto(id)).toBeNull();
    expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:photo");
    expect(camera.track.stop).toHaveBeenCalled();
  });

  it("disposes capture and its note subscription with the store scope", async () => {
    vi.useFakeTimers();
    await store.start("audio", NOTE, SPACE);
    expect(vi.getTimerCount()).toBe(1);
    store.$dispose();
    expect(capture.dispose).toHaveBeenCalledOnce();
    expect(mocks.unsubscribe).toHaveBeenCalledOnce();
    expect(vi.getTimerCount()).toBe(0);
    expect(mocks.close).toHaveBeenCalled();
  });
});
