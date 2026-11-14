import { API_PREFIX } from "~~/shared/constants/endpoints.js";

const NOTE_UPLOADS_API_PREFIX = `/${API_PREFIX}/notes/uploads`;

/**
 * Internal key selecting the Notes file lifecycle adapter.
 *
 * @description
 * Assigned by the server when reserving managed uploads. Clients provide the
 * Notes destination through its API and do not choose this key themselves.
 */
export const NOTE_FILE_CONSUMER = "notes";

/**
 * Notes-owned upload routes carrying destination and attachment data.
 *
 * @description
 * Byte transfer, source identity and original delivery use FILE_ENDPOINTS.
 */
export const NOTE_FILE_ENDPOINTS = {
  /**
   * Reserve or recover note attachments and single-item replacements.
   */
  UPLOADS: NOTE_UPLOADS_API_PREFIX,
  /**
   * Publish the verified original and return its Notes attachment identifiers.
   *
   * @param id - Reserved upload UUID
   *
   * @return Notes attachment publication route
   */
  FINISH: (id: string) => `${NOTE_UPLOADS_API_PREFIX}/${id}/finish`,
} as const;
