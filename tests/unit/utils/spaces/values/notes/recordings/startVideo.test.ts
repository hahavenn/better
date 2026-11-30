/**
 * Stable video encoder and replaceable input ownership.
 *
 * @module-tag files
 * @module-tag space/notes
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import startVideo from "~~/app/utils/spaces/values/notes/recordings/startVideo.js";

class Track extends EventTarget {
  stop = vi.fn();
  readonly kind: string;
  constructor(kind: string) {
    super();
    this.kind = kind;
  }
  getSettings = () => ({
    width: 640,
    height: 480,
  });
}
class Stream {
  readonly tracks: Track[];
  constructor(tracks: Track[]) {
    this.tracks = tracks;
  }
  getTracks() {
    return this.tracks;
  }
  getVideoTracks() {
    return this.tracks.filter((track) => track.kind === "video");
  }
  getAudioTracks() {
    return this.tracks.filter((track) => track.kind === "audio");
  }
  addTrack(track: Track) {
    this.tracks.push(track);
  }
}
const __native = (stream: Stream) => stream as unknown as MediaStream;
let context: Context;
let recorder: Recorder;
let output: Stream;
let video: {
  muted: boolean;
  playsInline: boolean;
  srcObject: MediaStream | null;
  readyState: number;
  videoWidth: number;
  videoHeight: number;
  play: ReturnType<typeof vi.fn>;
  pause: ReturnType<typeof vi.fn>;
  requestVideoFrameCallback: ReturnType<typeof vi.fn>;
  cancelVideoFrameCallback: ReturnType<typeof vi.fn>;
};
const painter = {
  clearRect: vi.fn(),
  drawImage: vi.fn(),
};
const canvas = {
  width: 0,
  height: 0,
  getContext: () => painter,
  captureStream: vi.fn(() => output),
};
const sources: {
  connect: ReturnType<typeof vi.fn>;
  disconnect: ReturnType<typeof vi.fn>;
}[] = [];
class Context {
  state = "running";
  onstatechange: (() => void) | null = null;
  silence = {
    offset: {
      value: 1,
    },
    connect: vi.fn(),
    start: vi.fn(),
    stop: vi.fn(),
    disconnect: vi.fn(),
  };
  destination = {
    stream: new Stream([
      new Track("audio"),
    ]),
    disconnect: vi.fn(),
  };
  createMediaStreamDestination = () => this.destination;
  createConstantSource = () => this.silence;
  createMediaStreamSource = () => {
    const node = {
      connect: vi.fn(),
      disconnect: vi.fn(),
    };
    sources.push(node);
    return node;
  };
  resume = vi.fn(() => Promise.resolve(undefined));
  suspend = vi.fn(() => Promise.resolve(undefined));
  close = vi.fn(() => Promise.resolve(undefined));
  constructor() {
    context = this;
  }
}
class Recorder {
  static isTypeSupported = () => true;
  state = "inactive";
  mimeType = "video/webm";
  onstop: (() => void) | null = null;
  onerror: (() => void) | null = null;
  ondataavailable: ((event: { data: Blob }) => void) | null = null;
  start = vi.fn(() => {
    this.state = "recording";
  });
  pause = vi.fn(() => {
    this.state = "paused";
  });
  resume = vi.fn(() => {
    this.state = "recording";
  });
  stop = vi.fn(() => {
    this.state = "inactive";
    this.ondataavailable?.({
      data: new Blob([
        "final",
      ]),
    });
    this.onstop?.();
  });
  constructor() {
    recorder = this;
  }
}

beforeEach(() => {
  vi.clearAllMocks();
  sources.length = 0;
  output = new Stream([
    new Track("video"),
  ]);
  video = {
    muted: false,
    playsInline: false,
    srcObject: null,
    readyState: 2,
    videoWidth: 640,
    videoHeight: 480,
    play: vi.fn(() => Promise.resolve(undefined)),
    pause: vi.fn(),
    requestVideoFrameCallback: vi.fn(() => 1),
    cancelVideoFrameCallback: vi.fn(),
  };
  vi.stubGlobal("document", {
    createElement: (tag: string) => (tag === "video" ? video : canvas),
  });
  vi.stubGlobal("AudioContext", Context);
  vi.stubGlobal("MediaRecorder", Recorder);
});
afterEach(() => vi.unstubAllGlobals());

describe("video bridge", () => {
  it("keeps output tracks/encoder across pause while releasing and replacing source devices", async () => {
    const first = new Stream([
      new Track("video"),
      new Track("audio"),
    ]);
    const interrupted = vi.fn();
    const capture = await startVideo(
      __native(first),
      null,
      interrupted,
      new AbortController().signal,
    );
    expect(video.muted).toBe(true);
    expect(context.silence.offset.value).toBe(0);
    const encoder = recorder;
    recorder.ondataavailable?.({
      data: new Blob([
        "first",
      ]),
    });
    capture.pause();
    expect(
      first.tracks.every((track) => track.stop.mock.calls.length === 1),
    ).toBe(true);
    expect(
      output.tracks.every((track) => track.stop.mock.calls.length === 0),
    ).toBe(true);
    const next = new Stream([
      new Track("video"),
    ]);
    const mic = new Stream([
      new Track("audio"),
    ]);
    await capture.replaceSource(__native(next), __native(mic));
    await capture.resume();
    expect(recorder).toBe(encoder);
    expect(recorder.resume).toHaveBeenCalledOnce();
    const file = await capture.stop();
    expect(await file.text()).toBe("firstfinal");
    expect(file.type).toBe("video/webm");
    expect(recorder.onstop).toBeNull();
    expect(
      [
        ...next.tracks,
        ...mic.tracks,
        ...output.tracks,
      ].every((track) => track.stop.mock.calls.length === 1),
    ).toBe(true);
    expect(
      sources.every((node) => node.disconnect.mock.calls.length === 1),
    ).toBe(true);
    expect(context.close).toHaveBeenCalledOnce();
    expect(context.silence.stop).toHaveBeenCalledOnce();
    expect(video.srcObject).toBeNull();
    expect(canvas.width).toBe(0);
    expect(canvas.height).toBe(0);
    expect(video.cancelVideoFrameCallback).toHaveBeenCalled();
    expect(interrupted).not.toHaveBeenCalled();
  });

  it("reports device loss, disposes on cancellation and rejects late replacement streams", async () => {
    const first = new Stream([
      new Track("video"),
    ]);
    const controller = new AbortController();
    const interrupt = vi.fn();
    const capture = await startVideo(
      __native(first),
      null,
      interrupt,
      controller.signal,
    );
    first.tracks[0]?.dispatchEvent(new Event("ended"));
    expect(interrupt).toHaveBeenCalledOnce();
    controller.abort();
    capture.dispose();
    expect(context.close).toHaveBeenCalledOnce();
    const late = new Stream([
      new Track("video"),
    ]);
    await capture.replaceSource(__native(late), null);
    expect(late.tracks[0]?.stop).toHaveBeenCalledOnce();
    expect(video.srcObject).toBeNull();
  });

  it("releases the bridge after playback setup fails", async () => {
    const first = new Stream([
      new Track("video"),
    ]);
    video.play.mockRejectedValueOnce(new Error("Cannot play"));
    await expect(
      startVideo(__native(first), null, vi.fn(), new AbortController().signal),
    ).rejects.toThrow("Cannot play");
    expect(first.tracks[0]?.stop).toHaveBeenCalledOnce();
    expect(context.close).toHaveBeenCalledOnce();
    expect(
      output.tracks.every((track) => track.stop.mock.calls.length === 1),
    ).toBe(true);
  });
});
