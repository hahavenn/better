import { Buffer } from "node:buffer";
import type { H3Event } from "h3";
import { getHeader } from "#imports";

import CustomError from "~~/shared/helpers/error/customError.js";

/**
 * Read a bounded JSON or multipart request using the native form parser.
 *
 * @param event - Incoming HTTP event
 * @param maxBytes - Actual byte limit for the complete multipart body
 * @param maxJsonBytes - Separate byte limit for JSON requests
 * @return Parsed JSON or FormData; CustomError for malformed/oversized bodies
 */
export default async function (
  event: H3Event,
  maxBytes: number,
  maxJsonBytes: number,
): Promise<unknown> {
  const contentType = getHeader(event, "content-type") ?? "";
  const mediaType = contentType.split(";")[0]?.trim().toLowerCase();
  if (mediaType !== "application/json" && mediaType !== "multipart/form-data") {
    throw CustomError.create({
      code: CustomError.codes.UNSUPPORTED,
      message: "Expected JSON or multipart/form-data",
    });
  }
  const limit = mediaType === "application/json" ? maxJsonBytes : maxBytes;
  const declared = Number(getHeader(event, "content-length"));
  if (declared > limit) {
    event.node.req.resume();
    throw CustomError.create({
      code: CustomError.codes.TOO_LARGE,
      message: "Request body too large",
    });
  }
  const chunks: Buffer[] = [];
  let length = 0;
  try {
    for await (const chunk of event.node.req.iterator({
      destroyOnReturn: false,
    })) {
      const bytes = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
      length += bytes.length;
      if (length > limit) {
        event.node.req.resume();
        throw CustomError.create({
          code: CustomError.codes.TOO_LARGE,
          message: "Request body too large",
        });
      }
      chunks.push(bytes);
    }
  } catch (error) {
    if (length > limit) {
      throw error;
    }
    throw CustomError.create({
      code: CustomError.codes.INVALID,
      message: "Incomplete request body",
    });
  }
  const body = Buffer.concat(chunks, length);
  try {
    if (mediaType === "application/json") {
      return JSON.parse(body.toString("utf8"));
    }
    const form = await new Response(Uint8Array.from(body), {
      headers: {
        "Content-Type": contentType,
      },
    }).formData();
    const fileBytes = [
      ...form.values(),
    ].reduce(
      (total, value) => total + (typeof value === "string" ? 0 : value.size),
      0,
    );
    if (body.length - fileBytes > maxJsonBytes) {
      throw CustomError.create({
        code: CustomError.codes.TOO_LARGE,
        message: "Multipart metadata too large",
      });
    }
    return form;
  } catch (error) {
    if (CustomError.check(error)) {
      throw error;
    }
    throw CustomError.create({
      code: CustomError.codes.INVALID,
      message: "Invalid request body",
    });
  }
}
