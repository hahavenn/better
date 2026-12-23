/**
 * Browser key and file lifetimes.
 *
 * @module-tag space/passwords
 */
import { argon2id } from "hash-wasm";
import { afterEach, describe, expect, it, vi } from "vitest";

import { ARGON_PROFILE } from "~~/shared/constants/spaces/values/passwords/limits.js";

import backup from "~~/app/utils/spaces/passwords/backup/index.js";
import keys from "~~/app/utils/spaces/passwords/crypto/index.js";
import csv from "~~/app/utils/spaces/passwords/csv/index.js";
import generate from "~~/app/utils/spaces/passwords/generate.js";

const CHARACTER_GROUPS = [
  /[A-Z]/,
  /[a-z]/,
  /[0-9]/,
  /[^a-zA-Z0-9\s]/,
];

/**
 * Exercise the real KDF while observing termination in the Node environment.
 *
 * @param pause - Hold worker delivery until cancellation
 * @return Spy shared by the worker instances for one test
 */
function installWorker(pause = false) {
  const terminate = vi.fn();

  function WorkerStub() {
    return {
      terminate,
      onmessage: (_event: { data: Uint8Array }) => undefined,
      async postMessage(input: { password: Uint8Array; salt: Uint8Array }) {
        if (!pause) {
          const data = await argon2id({
            ...ARGON_PROFILE,
            ...input,
            outputType: "binary",
          });
          this.onmessage({
            data,
          });
        }
      },
    };
  }
  vi.stubGlobal("Worker", WorkerStub);

  return terminate;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("Password protection", () => {
  it("binds the envelope to the space and checks the profile before starting work", async () => {
    const terminate = installWorker();
    const { signal } = new AbortController();
    const id = crypto.randomUUID();
    const key = keys.getRandomBytes(32);
    const master = "Synthetic phrase";
    const { envelope } = await keys.protectKey(id, key, master, signal);
    expect(await keys.openKey(id, envelope, master, signal)).toEqual(key);
    await expect(
      keys.openKey(id, envelope, "incorrect", signal),
    ).rejects.toThrow("wrong");
    await expect(
      keys.openKey(crypto.randomUUID(), envelope, master, signal),
    ).rejects.toThrow("wrong");
    await expect(
      keys.openKey(
        id,
        {
          ...envelope,
          salt: "",
        },
        master,
        signal,
      ),
    ).rejects.toThrow();
    expect(terminate).toHaveBeenCalledTimes(4);
  });

  it("releases an active derivation and never starts one after cancellation", async () => {
    const terminate = installWorker(true);
    const controller = new AbortController();
    const derive = () =>
      keys.deriveKey("Fixture", keys.getRandomBytes(16), controller.signal);
    const pending = derive();
    controller.abort();
    await expect(pending).rejects.toMatchObject({
      name: "AbortError",
    });
    await expect(derive()).rejects.toMatchObject({
      name: "AbortError",
    });
    expect(terminate).toHaveBeenCalledTimes(1);
  });

  it("round trips multi-block UTF-8 and rejects incomplete, altered and trailing blocks", async () => {
    installWorker();
    const { signal } = new AbortController();
    const chunks: Uint8Array<ArrayBuffer>[] = [];
    const writer = await backup.createWriter(
      "Fixture",
      (chunk) => {
        chunks.push(chunk);

        return Promise.resolve();
      },
      signal,
    );
    const records = Array.from(
      {
        length: 5,
      },
      (_, i) => ({
        login: String(i),
        password: "Synthetic fixture",
        description: "\n日本語".repeat(2200),
        createdAt: null,
        updatedAt: null,
      }),
    );
    await writer.append(records);
    await writer.finish();
    const file = new File(chunks, "fixture.passwords.better");
    expect(await backup.hasSignature(file)).toBe(true);
    expect(
      await backup.hasSignature(
        new File(
          [
            "other",
          ],
          "file.better",
        ),
      ),
    ).toBe(false);
    expect(await file.text()).not.toContain("Synthetic fixture");
    const visit = vi.fn((_row: unknown, _line: number) => Promise.resolve());
    const read = (data: Blob, password = "Fixture") =>
      backup.read(
        new File(
          [
            data,
          ],
          "fixture",
        ),
        password,
        signal,
        visit,
      );
    await read(file);
    expect(visit.mock.calls.map(([row]) => row)).toEqual(records);
    await expect(read(file, "other")).rejects.toThrow();
    await expect(read(file.slice(0, -1))).rejects.toThrow();
    await expect(
      read(
        new Blob([
          file,
          "x",
        ]),
      ),
    ).rejects.toThrow();
    const bytes = new Uint8Array(await file.arrayBuffer());
    bytes[45] = (bytes[45] ?? 0) + 1;
    await expect(
      read(
        new Blob([
          bytes,
        ]),
      ),
    ).rejects.toThrow();
  });

  it("preserves CSV cell content and generates all required character groups", () => {
    expect(
      csv.formatLine([
        'a"b',
        " x ",
        "a\nb",
      ]),
    ).toBe('"a""b"," x ","a\nb"\r\n');
    const password = generate();
    expect(password).toHaveLength(20);
    for (const group of CHARACTER_GROUPS) {
      expect(password).toMatch(group);
    }
  });
});
