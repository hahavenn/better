import { API_PREFIX } from "~~/shared/constants/endpoints.js";

const FILES_API_PREFIX = `/${API_PREFIX}/files`;
const UPLOADS_API_PREFIX = `/${API_PREFIX}/uploads`;

/**
 * Maximum number of concurrently processed upload tasks.
 *
 * @description
 * Additional files wait in the queue until an active task releases its slot.
 */
export const MAX_PARALLEL_UPLOADS = 2;

/**
 * Maximum number of concurrent browser preview jobs.
 */
export const MAX_PARALLEL_PREVIEWS = 1;

/**
 * Largest image original eligible for automatic preview generation, in bytes.
 *
 * @description
 * Larger files remain uploadable and openable without an automatic preview.
 */
export const IMAGE_PREVIEW_MAX_BYTES = 20_000_000;

/**
 * Largest video original eligible for automatic preview generation, in bytes.
 *
 * @description
 * Larger files remain uploadable and playable without an automatic preview.
 */
export const VIDEO_PREVIEW_MAX_BYTES = 100_000_000;

/**
 * Block size for the chained file fingerprint, in bytes.
 *
 * @description
 * Browser and server must use the same block boundaries to produce matching
 * fingerprints while keeping memory use bounded.
 */
export const FILE_FINGERPRINT_BLOCK_BYTES = 8 * 1024 * 1024;

/**
 * Unfinished upload lifetime after its last activity, in milliseconds.
 */
export const UPLOAD_EXPIRATION_MS = 7 * 24 * 60 * 60 * 1000;

/**
 * Shared routes for generic file transfer and original delivery.
 *
 * @description
 * Clients and the tus server reuse these API_PREFIX-based paths. Feature-owned
 * destinations use their own route constants.
 */
export const FILE_ENDPOINTS = {
  /**
   * Reserve independent uploads or list recoverable resources.
   */
  UPLOADS: UPLOADS_API_PREFIX,
  /**
   * Cancel an unfinished upload while retaining published originals.
   *
   * @param id - Reserved upload UUID
   *
   * @return Upload cancellation route
   */
  UPLOAD: (id: string) => `${UPLOADS_API_PREFIX}/${id}`,
  /**
   * Read or download a published original through native browser requests.
   *
   * @param id - Published original UUID
   * @param download - Force attachment delivery instead of inline viewing
   *
   * @return Protected original URL
   */
  CONTENT: (id: string, download = false) =>
    `${FILES_API_PREFIX}/${id}${download ? "?download=1" : ""}`,
  /**
   * Bind the original's fingerprint before transferring bytes.
   *
   * @param id - Reserved upload UUID
   *
   * @return Source identity route
   */
  FINGERPRINT: (id: string) => `${UPLOADS_API_PREFIX}/${id}/fingerprint`,
  /**
   * Verify uploaded bytes and publish the original idempotently.
   *
   * @param id - Reserved upload UUID
   *
   * @return Generic publication route
   */
  FINISH: (id: string) => `${UPLOADS_API_PREFIX}/${id}/finish`,
  /**
   * Read the accepted offset or stream bytes through tus.
   *
   * @param id - Reserved upload UUID
   *
   * @return Resumable transfer route
   */
  TRANSPORT: (id: string) => `${UPLOADS_API_PREFIX}/${id}/data`,
} as const;
