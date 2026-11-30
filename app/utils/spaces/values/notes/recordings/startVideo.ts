import type { VideoCapture } from "~/types/spaces/values/notes/recordings.js";

/**
 * Keep recorder tracks stable when a camera or display source is interrupted.
 *
 * @description
 * A canvas bridge and an owned audio graph let a resumed source feed the same
 * recorder. Encoded containers from different recorder sessions are never
 * concatenated. The hidden video is muted and the microphone is never played.
 *
 * @param stream - Initial camera or display source
 * @param microphone - Optional separate microphone
 * @param onInterruption - Notify the owner when an input becomes unavailable
 * @param signal - Capture owner's cancellation boundary
 * @return Controls, source replacement and complete resource disposal
 */
export default async function (
  stream: MediaStream,
  microphone: MediaStream | null,
  onInterruption: () => void,
  signal: AbortSignal,
): Promise<VideoCapture> {
  const video = document.createElement("video");
  video.muted = true;
  video.playsInline = true;
  const canvas = document.createElement("canvas");
  const settings = stream.getVideoTracks()[0]?.getSettings();
  // Keep encoded dimensions stable; resumed sources are fitted into this canvas.
  canvas.width = settings?.width || 1280;
  canvas.height = settings?.height || 720;
  const painter = canvas.getContext("2d");
  if (!painter || typeof canvas.captureStream !== "function") {
    throw new DOMException("Video capture unavailable", "NotSupportedError");
  }
  const context = new AudioContext();
  const destination = context.createMediaStreamDestination();
  // Keep the audio track clocked even when neither input supplies sound.
  const silence = context.createConstantSource();
  silence.offset.value = 0;
  silence.connect(destination);
  silence.start();
  let output: MediaStream;
  try {
    output = canvas.captureStream(30);
  } catch (error) {
    silence.stop();
    silence.disconnect();
    destination.disconnect();
    context.close().catch(() => undefined);
    throw error;
  }
  const mixedAudio = destination.stream.getAudioTracks()[0];
  if (mixedAudio) {
    output.addTrack(mixedAudio);
  }
  // Input devices are replaceable; output tracks live until final disposal.
  let sources: MediaStream[] = [];
  let nodes: MediaStreamAudioSourceNode[] = [];
  let disposed = false;
  let stopping = false;
  let frame: number | null = null;
  let animation: number | null = null;
  let recorder: MediaRecorder | null = null;
  // Video remains in this runtime; only audio has durable recovery checkpoints.
  const chunks: Blob[] = [];

  const interrupt = () => {
    if (!(disposed || stopping)) {
      onInterruption();
    }
  };
  /**
   * Release replaceable input devices without changing recorder output tracks.
   *
   * @description
   * Remove interruption listeners before stopping tracks during normal pause.
   */
  const releaseSources = () => {
    for (const source of sources) {
      for (const track of source.getTracks()) {
        track.removeEventListener("ended", interrupt);
        track.removeEventListener("mute", interrupt);
        track.stop();
      }
    }
    for (const node of nodes) {
      node.disconnect();
    }
    nodes = [];
    sources = [];
  };
  const draw = () => {
    if (disposed) {
      return;
    }
    if (video.readyState >= 2 && painter) {
      painter.clearRect(0, 0, canvas.width, canvas.height);
      const scale = Math.min(
        canvas.width / video.videoWidth,
        canvas.height / video.videoHeight,
      );
      const width = video.videoWidth * scale;
      const height = video.videoHeight * scale;
      painter.drawImage(
        video,
        (canvas.width - width) / 2,
        (canvas.height - height) / 2,
        width,
        height,
      );
    }
    // These frames are the captured data, not a decorative UI animation.
    if (typeof video.requestVideoFrameCallback === "function") {
      frame = video.requestVideoFrameCallback(draw);
    } else {
      animation = requestAnimationFrame(draw);
    }
  };
  /**
   * Feed newly granted devices into the existing canvas and audio bridge.
   *
   * @param next - Camera or display stream whose tracks become owned here.
   * @param mic - Optional separate microphone stream, also transferred here.
   * @return Completion of attaching and starting the new source video.
   */
  const replaceSource = async (next: MediaStream, mic: MediaStream | null) => {
    if (disposed) {
      for (const track of [
        ...next.getTracks(),
        ...(mic?.getTracks() ?? []),
      ]) {
        track.stop();
      }
      return;
    }
    releaseSources();
    sources = mic
      ? [
          next,
          mic,
        ]
      : [
          next,
        ];
    for (const source of sources) {
      if (source.getAudioTracks().length > 0) {
        const node = context.createMediaStreamSource(source);
        node.connect(destination);
        nodes.push(node);
      }
      for (const track of source.getTracks()) {
        track.addEventListener("ended", interrupt);
        track.addEventListener("mute", interrupt);
      }
    }
    if (frame !== null) {
      video.cancelVideoFrameCallback(frame);
      frame = null;
    }
    if (animation !== null) {
      cancelAnimationFrame(animation);
      animation = null;
    }
    video.srcObject = next;
    await video.play();
    draw();
  };
  /**
   * Release input/output tracks, frame callbacks and encoded data exactly once.
   *
   * @description
   * Finalization waits for the recorder's stop event before calling this;
   * cancellation may dispose immediately because its result is discarded.
   */
  const dispose = () => {
    if (disposed) {
      return;
    }
    disposed = true;
    signal.removeEventListener("abort", dispose);
    if (recorder && recorder.state !== "inactive") {
      recorder.stop();
    }
    if (frame !== null) {
      video.cancelVideoFrameCallback(frame);
    }
    if (animation !== null) {
      cancelAnimationFrame(animation);
    }
    video.pause();
    video.srcObject = null;
    releaseSources();
    for (const track of output.getTracks()) {
      track.stop();
    }
    context.onstatechange = null;
    silence.stop();
    silence.disconnect();
    destination.disconnect();
    context.close().catch(() => undefined);
    canvas.width = 0;
    canvas.height = 0;
    if (recorder) {
      recorder.ondataavailable = null;
      recorder.onerror = null;
    }
    chunks.length = 0;
  };
  signal.addEventListener("abort", dispose, {
    once: true,
  });
  try {
    signal.throwIfAborted();
    await replaceSource(stream, microphone);
    signal.throwIfAborted();
    await context.resume();
    signal.throwIfAborted();
    const mime = [
      "video/webm;codecs=vp9,opus",
      "video/webm;codecs=vp8,opus",
      "video/mp4",
      "video/webm",
    ].find((type) => MediaRecorder.isTypeSupported(type));
    const capture = new MediaRecorder(
      output,
      mime
        ? {
            mimeType: mime,
          }
        : undefined,
    );
    recorder = capture;
    // The stop event follows the final dataavailable event, including after pause.
    const result = new Promise<Blob>((resolve) => {
      capture.onstop = () => {
        capture.onstop = null;
        resolve(
          new Blob(chunks, {
            type: capture.mimeType || mime || "video/webm",
          }),
        );
        interrupt();
      };
    });
    capture.ondataavailable = (event) => {
      if (!disposed && event.data.size > 0) {
        chunks.push(event.data);
      }
    };
    capture.onerror = interrupt;
    context.onstatechange = () => {
      if (context.state !== "running") {
        interrupt();
      }
    };
    capture.start(1000);
    return {
      pause: () => {
        if (capture.state === "recording") {
          capture.pause();
        }
        // Retain the encoder and bridge so resume continues this same container.
        releaseSources();
        video.pause();
        video.srcObject = null;
        if (frame !== null) {
          video.cancelVideoFrameCallback(frame);
          frame = null;
        }
        if (animation !== null) {
          cancelAnimationFrame(animation);
          animation = null;
        }
        context.suspend().catch(() => undefined);
      },
      resume: async () => {
        if (capture.state === "inactive") {
          throw new Error("Video recorder ended");
        }
        await context.resume();
        if (capture.state === "paused") {
          capture.resume();
        }
      },
      replaceSource,
      stop: async () => {
        stopping = true;
        if (capture.state !== "inactive") {
          capture.stop();
        }
        const file = await result;
        dispose();
        return file;
      },
      dispose,
    };
  } catch (error) {
    dispose();
    throw error;
  }
}
