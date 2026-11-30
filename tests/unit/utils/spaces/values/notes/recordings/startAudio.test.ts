/**
 * Audio graph release boundaries.
 *
 * @module-tag files
 * @module-tag space/notes
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import startAudio from "~~/app/utils/spaces/values/notes/recordings/startAudio.js";

class Track extends EventTarget {
  stop = vi.fn();
}
const track = new Track();
const stream = {
  getTracks: () => [
    track,
  ],
} as unknown as MediaStream;
const source = {
  connect: vi.fn(),
  disconnect: vi.fn(),
};
const mute = {
  gain: {
    value: 1,
  },
  connect: vi.fn(),
  disconnect: vi.fn(),
};
let context: Context;
let node: Node;
class Context extends EventTarget {
  state = "running";
  destination = {};
  audioWorklet = {
    addModule: vi.fn<() => Promise<void>>(() => Promise.resolve()),
  };
  createMediaStreamSource = vi.fn(() => source);
  createGain = vi.fn(() => mute);
  resume = vi.fn(() => Promise.resolve(undefined));
  close = vi.fn(() => Promise.resolve(undefined));
  constructor() {
    super();
    context = this;
  }
}
class Node {
  port = {
    onmessage: null as ((event: MessageEvent) => void) | null,
    close: vi.fn(),
    postMessage: vi.fn(),
  };
  onprocessorerror: (() => void) | null = null;
  connect = vi.fn();
  disconnect = vi.fn();
  constructor() {
    node = this;
  }
}
const __emit = (data: object) =>
  node.port.onmessage?.(
    new MessageEvent("message", {
      data,
    }),
  );

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubGlobal("AudioContext", Context);
  vi.stubGlobal("AudioWorkletNode", Node);
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("microphone graph", () => {
  it("passes blocks and levels, flushes before stop, then ignores obsolete callbacks", async () => {
    const block = vi.fn();
    const level = vi.fn();
    const interrupted = vi.fn();
    const capture = await startAudio(
      stream,
      48_000,
      block,
      level,
      interrupted,
      new AbortController().signal,
    );
    __emit({
      peak: 0.6,
    });
    __emit({
      buffer: new ArrayBuffer(4),
    });
    expect(level).toHaveBeenCalledWith(0.6);
    expect(block.mock.calls[0]?.[0].size).toBe(4);
    const stopping = capture.stop();
    __emit({
      buffer: new ArrayBuffer(2),
      peak: 1,
    });
    __emit({
      flushed: true,
    });
    await stopping;
    expect(block).toHaveBeenCalledTimes(2);
    expect(level).toHaveBeenCalledOnce();
    expect(track.stop).toHaveBeenCalledOnce();
    expect(context.close).toHaveBeenCalledOnce();
    expect(node.onprocessorerror).toBeNull();
    expect(node.port.close).toHaveBeenCalledOnce();
    expect(node.port.onmessage).toBeNull();
    expect(source.disconnect).toHaveBeenCalledOnce();
    track.dispatchEvent(new Event("ended"));
    context.dispatchEvent(new Event("statechange"));
    expect(interrupted).not.toHaveBeenCalled();
    capture.dispose();
    expect(context.close).toHaveBeenCalledOnce();
  });

  it("reports source/context loss and bounds a flush without acknowledgement", async () => {
    vi.useFakeTimers();
    const interrupted = vi.fn();
    const capture = await startAudio(
      stream,
      48_000,
      vi.fn(),
      vi.fn(),
      interrupted,
      new AbortController().signal,
    );
    track.dispatchEvent(new Event("mute"));
    context.state = "suspended";
    context.dispatchEvent(new Event("statechange"));
    expect(interrupted).toHaveBeenCalledTimes(2);
    const stop = capture.stop();
    await vi.advanceTimersByTimeAsync(500);
    await stop;
    expect(track.stop).toHaveBeenCalledOnce();
    expect(vi.getTimerCount()).toBe(0);
  });

  it("releases a graph whose module finishes after cancellation", async () => {
    let finish: (() => void) | undefined;
    class PendingContext extends Context {
      override audioWorklet = {
        addModule: vi.fn(
          () =>
            new Promise<void>((resolve) => {
              finish = resolve;
            }),
        ),
      };
    }
    vi.stubGlobal("AudioContext", PendingContext);
    const controller = new AbortController();
    const result = startAudio(
      stream,
      48_000,
      vi.fn(),
      vi.fn(),
      vi.fn(),
      controller.signal,
    );
    const rejected = expect(result).rejects.toMatchObject({
      name: "AbortError",
    });
    controller.abort();
    finish?.();
    await rejected;
    expect(track.stop).toHaveBeenCalledOnce();
    expect(context.close).toHaveBeenCalledOnce();
  });
});
