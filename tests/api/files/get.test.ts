/**
 * Tests for files.
 *
 * @module-tag files
 */
import { beforeAll, describe, expect, it } from "vitest";

import { FILE_ENDPOINTS } from "~~/shared/constants/files.js";

import ApiHelper from "~~/tests/helpers/api/index.js";
import FilesHelper from "~~/tests/helpers/files/index.js";
import UsersHelper from "~~/tests/helpers/users/index.js";

describe("GET and HEAD original", () => {
  let Cookie: string;
  let file: Awaited<ReturnType<typeof FilesHelper.publish>>;
  const bytes = new Uint8Array([
    0,
    1,
    2,
    3,
    4,
    5,
    6,
    7,
    8,
    9,
  ]);
  beforeAll(async () => {
    ({ Cookie } = await UsersHelper.register({
      username: ApiHelper.generate(),
      password: ApiHelper.generate(),
    }));
    file = await FilesHelper.publish(Cookie, bytes, {
      name: 'Отчёт "2026".pdf',
      mime: "application/pdf",
    });
  });

  describe("auth", () => {
    it("conceals originals from other users and rejects missing or invalid identities", async () => {
      const foreign = await UsersHelper.register({
        username: ApiHelper.generate(),
        password: ApiHelper.generate(),
      });
      expect(
        (await ApiHelper.fetch(FILE_ENDPOINTS.CONTENT(file.id), {})).status,
      ).toBe(401);
      await Promise.all(
        (
          [
            [
              "GET",
              "",
            ],
            [
              "GET",
              "?download=1",
            ],
            [
              "HEAD",
              "",
            ],
            [
              "HEAD",
              "?download=1",
            ],
          ] as const
        ).map(async ([method, suffix]) => {
          const response = await ApiHelper.fetch(
            `${FILE_ENDPOINTS.CONTENT(file.id)}${suffix}`,
            {
              method,
              headers: {
                Cookie: foreign.Cookie,
                Range: "bytes=0-1",
              },
            },
          );
          expect(response.status).toBe(404);
          expect(response.headers.get("Content-Range")).toBeNull();
          expect(response.headers.get("Content-Disposition")).toBeNull();
        }),
      );
      expect(
        (
          await ApiHelper.fetch(FILE_ENDPOINTS.CONTENT("invalid"), {
            headers: {
              Cookie,
            },
          })
        ).status,
      ).toBe(404);
    });
  });

  describe("other", () => {
    it("serves exact bytes and HEAD headers with safely encoded names", async () => {
      const original = await ApiHelper.fetch(FILE_ENDPOINTS.CONTENT(file.id), {
        headers: {
          Cookie,
        },
      });
      expect(original.status).toBe(200);
      expect(new Uint8Array(await original.arrayBuffer())).toEqual(bytes);
      expect(original.headers.get("Content-Type")).toBe("application/pdf");
      expect(original.headers.get("Content-Disposition")).toContain("inline;");
      expect(original.headers.get("Content-Disposition")).toContain(
        encodeURIComponent(file.name),
      );
      expect(original.headers.get("X-Content-Type-Options")).toBe("nosniff");
      expect(original.headers.get("Cache-Control")).toBe("private, no-cache");
      const head = await ApiHelper.fetch(FILE_ENDPOINTS.CONTENT(file.id), {
        method: "HEAD",
        headers: {
          Cookie,
        },
      });
      expect(head.headers.get("Content-Length")).toBe("10");
      expect(head.headers.get("Accept-Ranges")).toBe("bytes");
      expect((await head.arrayBuffer()).byteLength).toBe(0);
      const download = await ApiHelper.fetch(
        FILE_ENDPOINTS.CONTENT(file.id, true),
        {
          headers: {
            Cookie,
          },
        },
      );
      expect(download.headers.get("Content-Disposition")).toContain(
        "attachment;",
      );
    });

    it.each([
      [
        "bytes=2-4",
        [
          2,
          3,
          4,
        ],
        "bytes 2-4/10",
      ],
      [
        "bytes=8-",
        [
          8,
          9,
        ],
        "bytes 8-9/10",
      ],
      [
        "bytes=-3",
        [
          7,
          8,
          9,
        ],
        "bytes 7-9/10",
      ],
      [
        "bytes=8-99",
        [
          8,
          9,
        ],
        "bytes 8-9/10",
      ],
    ] as const)(
      "streams the exact range %s",
      async (range, expected, contentRange) => {
        const response = await ApiHelper.fetch(
          FILE_ENDPOINTS.CONTENT(file.id),
          {
            headers: {
              Cookie,
              Range: range,
            },
          },
        );
        expect(response.status).toBe(206);
        expect([
          ...new Uint8Array(await response.arrayBuffer()),
        ]).toEqual(expected);
        expect(response.headers.get("Content-Range")).toBe(contentRange);
        expect(Number(response.headers.get("Content-Length"))).toBe(
          expected.length,
        );
      },
    );

    it.each([
      "bytes=10-",
      "bytes=5-2",
      "bytes=-0",
      "bytes=",
      "bytes=0-1,3-4",
      "bytes=99999999999999999999-",
    ])("rejects unsatisfiable or unsupported range %s", async (Range) => {
      const response = await ApiHelper.fetch(FILE_ENDPOINTS.CONTENT(file.id), {
        headers: {
          Cookie,
          Range,
        },
      });
      expect(response.status).toBe(416);
      expect(response.headers.get("Content-Range")).toBe("bytes */10");
    });

    it("returns 304 for a current ETag and ignores ranges for an outdated If-Range", async () => {
      const etag = `"${FilesHelper.fingerprint(bytes)}"`;
      const cached = await ApiHelper.fetch(FILE_ENDPOINTS.CONTENT(file.id), {
        headers: {
          Cookie,
          "If-None-Match": etag,
        },
      });
      expect(cached.status).toBe(304);
      expect((await cached.arrayBuffer()).byteLength).toBe(0);
      const changed = await ApiHelper.fetch(FILE_ENDPOINTS.CONTENT(file.id), {
        headers: {
          Cookie,
          Range: "bytes=2-4",
          "If-Range": '"old"',
        },
      });
      expect(changed.status).toBe(200);
      expect(new Uint8Array(await changed.arrayBuffer())).toEqual(bytes);
      const matching = await ApiHelper.fetch(FILE_ENDPOINTS.CONTENT(file.id), {
        headers: {
          Cookie,
          Range: "bytes=2-4",
          "If-Range": etag,
        },
      });
      expect(matching.status).toBe(206);
    });

    it.each([
      "image/svg+xml",
      "text/html",
    ])(
      "forces executable %s originals to attachment downloads",
      async (mime) => {
        const executable = await FilesHelper.publish(
          Cookie,
          new TextEncoder().encode("<script>alert(1)</script>"),
          {
            mime,
          },
        );
        const response = await ApiHelper.fetch(
          FILE_ENDPOINTS.CONTENT(executable.id),
          {
            headers: {
              Cookie,
            },
          },
        );
        expect(response.headers.get("Content-Type")).toBe(
          "application/octet-stream",
        );
        expect(response.headers.get("Content-Disposition")).toContain(
          "attachment;",
        );
        expect(response.headers.get("Content-Security-Policy")).toContain(
          "sandbox",
        );
      },
    );
  });
});
