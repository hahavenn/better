import { EventEmitter } from "node:events";
import process from "node:process";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import runTypeChecks from "~~/scripts/utils/runTypeChecks.js";

const { readFileMock, spawnMock } = vi.hoisted(() => ({
  readFileMock: vi.fn(),
  spawnMock: vi.fn(),
}));

vi.mock("node:child_process", () => ({
  spawn: spawnMock,
}));
vi.mock("node:fs", () => ({
  readFileSync: readFileMock,
}));

describe("typecheck process ownership", () => {
  const children: EventEmitter[] = [];

  beforeEach(() => {
    vi.useFakeTimers();
    vi.clearAllMocks();
    children.length = 0;
    readFileMock.mockReturnValue("MemAvailable: 8388608 kB\n");
    spawnMock.mockImplementation(() => {
      const child = Object.assign(new EventEmitter(), {
        pid: 12_345,
      });
      children.push(child);
      return child;
    });
    vi.spyOn(process, "kill").mockReturnValue(true);
    vi.spyOn(console, "info").mockImplementation(() => undefined);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it("waits for each context and checks all suites without starting servers", async () => {
    const sigint = process.listenerCount("SIGINT");
    const sigterm = process.listenerCount("SIGTERM");
    const work = runTypeChecks();
    async function complete(index = 0): Promise<void> {
      if (index === 8) {
        return;
      }
      expect(spawnMock).toHaveBeenCalledTimes(index + 1);
      children[index]?.emit("close", 0, null);
      await Promise.resolve();
      await Promise.resolve();
      return complete(index + 1);
    }
    await complete();
    await work;
    const argumentsByStep = spawnMock.mock.calls.map((call) => call[1]);
    expect(argumentsByStep).toEqual([
      [
        "--max-old-space-size=1536",
        "--import",
        "tsx",
        "scripts/generators/_.ts",
      ],
      [
        "--max-old-space-size=1536",
        "node_modules/@nuxt/cli/bin/nuxi.mjs",
        "prepare",
        "--dotenv",
        ".env.example",
      ],
      [
        "--max-old-space-size=1536",
        "node_modules/vue-tsc/bin/vue-tsc.js",
        "--build",
        "--force",
        "--pretty",
        "false",
      ],
      ...[
        "tests/tsconfig.json",
        "tests/nuxt/tsconfig.json",
        "tests/memory/tsconfig.json",
      ].map((path) => [
        "--max-old-space-size=1536",
        "node_modules/vue-tsc/bin/vue-tsc.js",
        "--noEmit",
        "--project",
        path,
      ]),
      [
        "--max-old-space-size=1536",
        "node_modules/typescript/bin/tsc",
        "--noEmit",
        "--project",
        "scripts/tsconfig.json",
      ],
      [
        "--max-old-space-size=1536",
        "node_modules/vue-tsc/bin/vue-tsc.js",
        "--noEmit",
        "--project",
        "docs/tsconfig.json",
      ],
    ]);
    expect(spawnMock.mock.calls[0]?.[2]).toMatchObject({
      detached: true,
      env: {
        NUXT_BUILD_DIR: ".nuxt",
      },
      stdio: "inherit",
    });
    expect(process.listenerCount("SIGINT")).toBe(sigint);
    expect(process.listenerCount("SIGTERM")).toBe(sigterm);
    expect(vi.getTimerCount()).toBe(0);
    expect(process.kill).not.toHaveBeenCalled();
  });

  it("propagates checker failure and does not start another context", async () => {
    const work = runTypeChecks();
    const result = expect(work).rejects.toThrow(
      "Generated project sources failed (2)",
    );
    children[0]?.emit("close", 2, null);
    await result;
    expect(spawnMock).toHaveBeenCalledOnce();
    expect(vi.getTimerCount()).toBe(0);
  });

  it("propagates spawn errors and clears its resources", async () => {
    const work = runTypeChecks();
    const result = expect(work).rejects.toThrow("spawn failed");
    children[0]?.emit("error", new Error("spawn failed"));
    await result;
    expect(spawnMock).toHaveBeenCalledOnce();
    expect(vi.getTimerCount()).toBe(0);
  });

  it("refuses to spawn below the available-RAM floor", async () => {
    readFileMock.mockReturnValue("MemAvailable: 1048576 kB\n");
    await expect(runTypeChecks()).rejects.toThrow("available RAM below 2 GiB");
    expect(spawnMock).not.toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);
  });

  it("terminates only its active group on falling RAM and escalates a stalled exit", async () => {
    const work = runTypeChecks();
    const result = expect(work).rejects.toThrow("available RAM below 2 GiB");
    readFileMock.mockReturnValue("MemAvailable: 1048576 kB\n");
    await vi.advanceTimersByTimeAsync(1000);
    expect(process.kill).toHaveBeenCalledWith(-12_345, "SIGTERM");
    await vi.advanceTimersByTimeAsync(3000);
    expect(process.kill).toHaveBeenCalledWith(-12_345, "SIGKILL");
    children[0]?.emit("close", null, "SIGKILL");
    await result;
    expect(spawnMock).toHaveBeenCalledOnce();
    expect(vi.getTimerCount()).toBe(0);
  });

  it("clears the forced-kill deadline after a graceful interruption", async () => {
    const work = runTypeChecks();
    const result = expect(work).rejects.toThrow("Type checking interrupted");
    const interrupt = process.listeners("SIGINT").at(-1);
    expect(interrupt).toBeTypeOf("function");
    interrupt?.("SIGINT");
    expect(process.kill).toHaveBeenCalledWith(-12_345, "SIGTERM");
    children[0]?.emit("close", null, "SIGTERM");
    await result;
    expect(process.kill).toHaveBeenCalledOnce();
    expect(vi.getTimerCount()).toBe(0);
  });
});
