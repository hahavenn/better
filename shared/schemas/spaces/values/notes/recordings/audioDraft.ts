import { z } from "zod";

/**
 * Validate recoverable audio checkpoint metadata.
 *
 * @description
 * Account ownership is provided by the storage namespace. Audio bytes live in
 * ordered mono PCM16 block files, outside this metadata object.
 */
export default z.object({
  /**
   * @description
   * Local recording UUID; also names its account-owned draft directory.
   */
  id: z.uuid(),

  /**
   * @description
   * Output WAV filename retained across recovery and upload retries.
   */
  name: z.string().min(1),
  /**
   * @description
   * Mono PCM samples per second; duration equals samples / sampleRate.
   */
  sampleRate: z.number().int().positive(),
  /**
   * @description
   * Persisted metadata format version; version 1 uses mono PCM16 blocks.
   */
  version: z.literal(1),

  /**
   * @description
   * Number of ordered PCM block files referenced by this checkpoint.
   */
  chunks: z.number().int().nonnegative(),
  /**
   * @description
   * Total mono PCM16 samples in those blocks, excluding WAV headers.
   */
  samples: z.number().int().nonnegative(),

  /**
   * @description
   * Note receiving this draft when the user sends the recording.
   */
  noteId: z.uuid(),
  /**
   * @description
   * Last checkpointed space of the destination note.
   */
  spaceId: z.uuid(),
  /**
   * @description
   * Stable upload task UUID after handoff; null before the first send.
   */
  uploadId: z.uuid().nullable(),

  /**
   * @description
   * Draft creation time as an ISO UTC string with millisecond precision.
   */
  createdAt: z.iso.datetime({
    precision: 3,
  }),
  /**
   * @description
   * Latest checkpoint metadata time in the same ISO UTC format.
   */
  updatedAt: z.iso.datetime({
    precision: 3,
  }),
});
