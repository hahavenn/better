import type { AudioCapture } from "~/types/spaces/values/notes/recordings.js";

import processorUrl from "./pcmProcessor.ts?worker&url";

/**
 * Capture resumable mono PCM without depending on an unfinished media container.
 *
 * @param stream - Granted microphone stream owned by this operation
 * @param sampleRate - Stable rate retained across draft continuations
 * @param onBlock - Accept one complete PCM block
 * @param onLevel - Accept the peak measured over each metering interval
 * @param onInterruption - Report an unavailable source or suspended processor
 * @param signal - Capture owner's cancellation boundary
 * @return Explicit flush and immediate disposal boundaries
 */
export default async function (
  stream: MediaStream,
  sampleRate: number,
  onBlock: (block: Blob) => void,
  onLevel: (peak: number) => void,
  onInterruption: () => void,
  signal: AbortSignal,
): Promise<AudioCapture> {
  const context = new AudioContext({
    sampleRate,
  });
  let node: AudioWorkletNode | null = null;
  let disposed = false;
  // Expected stop must not report device/context teardown as an interruption.
  let stopping = false;
  // The worklet acknowledges its final partial block before normal release.
  let finishFlush: (() => void) | null = null;
  let flushTimer: ReturnType<typeof setTimeout> | null = null;
  const source = context.createMediaStreamSource(stream);
  // A silent destination keeps the graph processing without microphone echo.
  const mute = context.createGain();
  mute.gain.value = 0;
  const interrupt = () => {
    if (!(stopping || disposed)) {
      onInterruption();
    }
  };
  const onContextState = () => {
    if (context.state !== "running") {
      interrupt();
    }
  };
  /**
   * Release this graph once, including pending setup or flush cancellation.
   *
   * @description
   * Mark disposal before stopping tracks so resulting browser events and late
   * worklet messages cannot append data or report a false interruption.
   */
  const dispose = () => {
    if (disposed) {
      return;
    }
    disposed = true;
    signal.removeEventListener("abort", dispose);
    if (flushTimer !== null) {
      clearTimeout(flushTimer);
    }
    finishFlush?.();
    finishFlush = null;
    context.removeEventListener("statechange", onContextState);
    for (const track of stream.getTracks()) {
      track.removeEventListener("ended", interrupt);
      track.removeEventListener("mute", interrupt);
      track.stop();
    }
    source.disconnect();
    node?.disconnect();
    if (node) {
      node.onprocessorerror = null;
      node.port.onmessage = null;
      node.port.close();
    }
    mute.disconnect();
    context.close().catch(() => undefined);
  };
  signal.addEventListener("abort", dispose, {
    once: true,
  });
  try {
    signal.throwIfAborted();
    await context.audioWorklet.addModule(processorUrl);
    signal.throwIfAborted();
    node = new AudioWorkletNode(context, "note-pcm");
    node.port.onmessage = (
      event: MessageEvent<{
        buffer?: ArrayBuffer;
        peak?: number;
        flushed?: boolean;
      }>,
    ) => {
      if (disposed) {
        return;
      }
      if (event.data.buffer) {
        onBlock(
          new Blob([
            event.data.buffer,
          ]),
        );
      }
      if (event.data.peak !== undefined && !stopping) {
        onLevel(event.data.peak);
      }
      if (event.data.flushed) {
        finishFlush?.();
      }
    };
    node.onprocessorerror = interrupt;
    source.connect(node);
    node.connect(mute);
    mute.connect(context.destination);
    await context.resume();
    signal.throwIfAborted();
    for (const track of stream.getTracks()) {
      track.addEventListener("ended", interrupt);
      track.addEventListener("mute", interrupt);
    }
    context.addEventListener("statechange", onContextState);
    return {
      dispose,
      stop: async () => {
        if (disposed || stopping) {
          return;
        }
        stopping = true;
        await new Promise<void>((resolve) => {
          finishFlush = resolve;
          // Bound cleanup when a suspended/failed worklet cannot acknowledge.
          // The timeout releases hardware; it cannot guarantee the last block.
          flushTimer = setTimeout(resolve, 500);
          node?.port.postMessage("flush");
        });
        dispose();
      },
    };
  } catch (error) {
    dispose();
    throw error;
  }
}
