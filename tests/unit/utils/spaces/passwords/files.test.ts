/**
 * Password file validation and output ownership.
 *
 * @module-tag space/passwords
 */
import { afterEach, describe, expect, it, vi } from "vitest";

import createClient from "~~/app/utils/spaces/passwords/client/index.js";
import files from "~~/app/utils/spaces/passwords/files/index.js";

const access = {
  mode: "server",
  contentRevision: 1,
  generation: 1,
  wrappingRevision: 1,
  dek: null,
} as const;
const record = {
  login: "Reader",
  password: "Synthetic",
  description: "Library",
  createdAt: null,
  updatedAt: null,
};

/**
 * Supply decoded records from a single worker message and track its release.
 *
 * @param data - Rows returned by the parser or null for malformed input
 * @return Spy recording parser disposal
 */
function installParser(data: string[][] | null) {
  const terminate = vi.fn();

  function Parser() {
    return {
      terminate,
      onmessage: (_event: unknown) => undefined,
      postMessage(bytes: ArrayBuffer | null) {
        this.onmessage({
          data: bytes ? data : [],
        });
      },
    };
  }
  vi.stubGlobal("Worker", Parser);

  return terminate;
}

describe("Password files", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("maps reordered columns, counts exact duplicates and reports only positions and reasons", async () => {
    const terminate = installParser([
      [
        "secret",
        "name",
        "notes",
      ],
      [
        "Synthetic",
        "Reader",
        "Library",
      ],
      [
        "Synthetic",
        "Reader",
        "Library ",
      ],
      [
        "Synthetic",
        "Reader",
        "Library ",
      ],
      [
        "",
        "Reader",
        "Library",
      ],
      [
        "secret",
        "invalid width",
      ],
      [
        "secret",
        "Reader",
        "x".repeat(10_001),
      ],
    ]);
    const { signal } = new AbortController();
    const request = vi.fn().mockResolvedValue({
      ok: true,
      data: {
        rows: [
          {
            ...record,
            id: "one",
          },
        ],
        cursor: null,
      },
    });
    const api = createClient(request, "space", signal);
    const write = vi.fn().mockResolvedValue(undefined);

    const review = await files.inspect(
      api,
      access,
      {
        file: new File(
          [
            "sample",
          ],
          "entries.csv",
        ),
        password: "",
        secured: false,
        skip: true,
        columns: [
          1,
          0,
          2,
        ],
      },
      signal,
      vi.fn(),
      write,
    );
    expect(review).toEqual({
      duplicates: 2,
      valid: 1,
      invalid: 3,
      errors: [
        {
          line: 5,
          reason: "missingPassword",
        },
        {
          line: 6,
          reason: "shape",
        },
        {
          line: 7,
          reason: "longDescription",
        },
      ],
    });
    expect(write).toHaveBeenCalledWith([
      {
        ...record,
        description: "Library ",
      },
    ]);
    expect(terminate).toHaveBeenCalledOnce();
  });

  it("terminates the parser on a malformed file and stages nothing", async () => {
    const terminate = installParser(null);
    const { signal } = new AbortController();
    const write = vi.fn();
    const api = createClient(vi.fn(), "space", signal);

    await expect(
      files.inspect(
        api,
        access,
        {
          file: new File(
            [
              "sample",
            ],
            "entries.csv",
          ),
          password: "",
          secured: false,
          skip: false,
          columns: [
            0,
            1,
            2,
          ],
        },
        signal,
        vi.fn(),
        write,
      ),
    ).rejects.toThrow("invalid");
    expect(write).not.toHaveBeenCalled();
    expect(terminate).toHaveBeenCalledOnce();
  });

  it.each([
    true,
    false,
  ])(
    "closes a complete CSV or aborts a failed stream, fail = %s",
    async (fail) => {
      const { signal } = new AbortController();
      const sink = {
        write: vi.fn().mockResolvedValue(undefined),
        abort: vi.fn().mockResolvedValue(undefined),
        close: vi.fn().mockResolvedValue(undefined),
      };
      const createWritable = vi.fn().mockResolvedValue(sink);
      vi.stubGlobal(
        "showSaveFilePicker",
        vi.fn().mockResolvedValue({
          createWritable,
        }),
      );
      const request = vi.fn().mockResolvedValue({
        ok: true,
        data: {
          rows: [
            record,
          ],
          cursor: null,
        },
      });
      const api = createClient(request, "space", signal);
      if (fail) {
        sink.write.mockRejectedValueOnce(new Error("disk"));
      }

      const save = files.save(api, access, false, "", signal, vi.fn());
      if (fail) {
        await expect(save).rejects.toThrow("disk");
        expect(sink.abort).toHaveBeenCalledOnce();
        expect(sink.close).not.toHaveBeenCalled();
      } else {
        await save;
        expect(
          sink.write.mock.calls.map(([data]) => new TextDecoder().decode(data)),
        ).toEqual([
          "login,password,description\r\n",
          '"Reader","Synthetic","Library"\r\n',
        ]);
        expect(sink.close).toHaveBeenCalledOnce();
        expect(sink.abort).not.toHaveBeenCalled();
      }
    },
  );
});
