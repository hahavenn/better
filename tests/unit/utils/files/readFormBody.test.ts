import { Readable } from "node:stream";
import type { H3Event } from "h3";
import { describe, expect, it, vi } from "vitest";

import FilesUtils from "~~/server/utils/files/index.js";
import CustomError from "~~/shared/helpers/error/customError.js";

vi.mock("#imports", () => ({
  getHeader: (incoming: H3Event, name: string) =>
    incoming.node.req.headers[name],
}));

function event(
  chunks: (string | Buffer)[],
  type = "application/json",
  length?: number,
) {
  const req = Object.assign(Readable.from(chunks), {
    headers: {
      "content-type": type,
      ...(length === undefined
        ? {}
        : {
            "content-length": String(length),
          }),
    },
  });
  return {
    node: {
      req,
    },
  } as unknown as H3Event;
}

describe("bounded form request reader", () => {
  it("reads JSON up to the exact actual limit", async () => {
    expect(
      await FilesUtils.readFormBody(
        event([
          "{",
          "}",
        ]),
        100,
        2,
      ),
    ).toEqual({});
    await expect(
      FilesUtils.readFormBody(
        event([
          "{",
          "  }",
        ]),
        100,
        2,
      ),
    ).rejects.toEqual({
      code: CustomError.codes.TOO_LARGE,
      message: "Request body too large",
    });
  });
  it("checks declared length and actual chunked bytes independently", async () => {
    await expect(
      FilesUtils.readFormBody(
        event(
          [
            "{}",
          ],
          "application/json",
          100,
        ),
        10,
        10,
      ),
    ).rejects.toEqual({
      code: CustomError.codes.TOO_LARGE,
      message: "Request body too large",
    });
    await expect(
      FilesUtils.readFormBody(
        event([
          "{",
          "    }",
        ]),
        100,
        3,
      ),
    ).rejects.toEqual({
      code: CustomError.codes.TOO_LARGE,
      message: "Request body too large",
    });
    await expect(
      FilesUtils.readFormBody(
        event(
          [
            "{",
            "    }",
          ],
          "application/json",
          2,
        ),
        100,
        3,
      ),
    ).rejects.toEqual({
      code: CustomError.codes.TOO_LARGE,
      message: "Request body too large",
    });
  });
  it("parses native multipart and rejects excessive non-file bytes", {
    tags: [
      "files",
    ],
  }, async () => {
    const body = new FormData();
    body.append("report", "{}");
    body.append(
      "files",
      new File(
        [
          "evidence",
        ],
        "log.txt",
      ),
    );
    const response = new Response(body);
    const bytes = Buffer.from(await response.arrayBuffer());
    const type = response.headers.get("content-type") ?? "";
    const parsed = await FilesUtils.readFormBody(
      event(
        [
          bytes,
        ],
        type,
      ),
      bytes.length,
      1000,
    );
    expect(parsed).toBeInstanceOf(FormData);
    expect((parsed as FormData).get("report")).toBe("{}");
    await expect(
      FilesUtils.readFormBody(
        event(
          [
            bytes,
          ],
          type,
        ),
        bytes.length,
        2,
      ),
    ).rejects.toEqual({
      code: CustomError.codes.TOO_LARGE,
      message: "Multipart metadata too large",
    });
  });
  it("rejects malformed JSON, unsupported types and incomplete multipart", {
    tags: [
      "files",
    ],
  }, async () => {
    await expect(
      FilesUtils.readFormBody(
        event([
          "{",
        ]),
        100,
        100,
      ),
    ).rejects.toEqual({
      code: CustomError.codes.INVALID,
      message: "Invalid request body",
    });
    await expect(
      FilesUtils.readFormBody(
        event(
          [
            "{}",
          ],
          "text/plain",
        ),
        100,
        100,
      ),
    ).rejects.toEqual({
      code: CustomError.codes.UNSUPPORTED,
      message: "Expected JSON or multipart/form-data",
    });
    await expect(
      FilesUtils.readFormBody(
        event(
          [
            "truncated",
          ],
          "multipart/form-data; boundary=example",
        ),
        100,
        100,
      ),
    ).rejects.toEqual({
      code: CustomError.codes.INVALID,
      message: "Invalid request body",
    });
  });
  it("maps an interrupted request to a validation failure", async () => {
    const source = event([]);
    source.node.req.destroy(new Error("connection lost"));
    await expect(FilesUtils.readFormBody(source, 100, 100)).rejects.toEqual({
      code: CustomError.codes.INVALID,
      message: "Incomplete request body",
    });
  });
});
