// These globals are provided only inside AudioWorkletGlobalScope. DOM's
// standard declarations describe the main-thread node, not this processor.
declare const sampleRate: number;
declare class AudioWorkletProcessor {
  readonly port: MessagePort;
}
declare function registerProcessor(
  name: string,
  processor: typeof AudioWorkletProcessor,
): void;

// Meter updates are independent of the one-second PCM persistence blocks.
const LEVEL_INTERVAL_MS = 150;

/**
 * Convert microphone frames to resumable mono PCM16 outside the UI thread.
 *
 * @description
 * Send one-second PCM blocks and independent meter updates to the capture
 * owner. A flush message emits the remaining partial block before its
 * acknowledgement, then stops processing this segment.
 */
export default class NotePcmProcessor extends AudioWorkletProcessor {
  private readonly samples = new Int16Array(sampleRate);
  private readonly levelSamples = Math.max(
    1,
    Math.round((sampleRate * LEVEL_INTERVAL_MS) / 1000),
  );
  private position: number;
  private peak = 0;
  private levelPosition = 0;
  private active: boolean;

  constructor() {
    super();
    this.position = 0;
    this.active = true;
    this.port.onmessage = () => {
      this.active = false;
      this.flush();
      this.port.postMessage({
        flushed: true,
      });
    };
  }

  /**
   * Transfer a copy of the filled buffer while retaining the reusable buffer.
   *
   * @description
   * The flush acknowledgement follows this message on the same port, so the
   * capture owner receives the final partial block before releasing the graph.
   */
  private flush() {
    if (!this.position) {
      return;
    }
    const buffer = this.samples.slice(0, this.position).buffer;
    this.port.postMessage(
      {
        buffer,
      },
      [
        buffer,
      ],
    );
    this.position = 0;
  }

  /**
   * Downmix one render quantum, clamp samples and emit PCM/meter messages.
   *
   * @param inputs - Input streams containing one float array per audio channel.
   * @return Whether the browser should keep processing this capture segment.
   */
  process(inputs: Float32Array[][]) {
    if (!this.active) {
      return false;
    }
    const channels = inputs[0];
    const firstChannel = channels?.[0];
    if (!(channels && firstChannel)) {
      return true;
    }
    for (let index = 0; index < firstChannel.length; index++) {
      let sample = 0;
      for (const channel of channels) {
        sample += (channel[index] ?? 0) / channels.length;
      }
      sample = Math.max(-1, Math.min(1, sample));
      this.samples[this.position++] = Math.round(
        sample * (sample < 0 ? 32_768 : 32_767),
      );
      this.peak = Math.max(this.peak, Math.abs(sample));
      if (++this.levelPosition === this.levelSamples) {
        this.port.postMessage({
          peak: this.peak,
        });
        this.levelPosition = 0;
        this.peak = 0;
      }
      if (this.position === this.samples.length) {
        this.flush();
      }
    }
    return true;
  }
}

registerProcessor("note-pcm", NotePcmProcessor);
