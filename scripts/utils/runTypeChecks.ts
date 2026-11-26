import { type ChildProcess, spawn } from "node:child_process";
import { readFileSync } from "node:fs";
import process from "node:process";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));
const MIN_AVAILABLE_KIB = 2 * 1024 * 1024;
const AVAILABLE_MEMORY = /^MemAvailable:\s+(\d+)/m;
const STEPS = [
  {
    name: "Generated project sources",
    args: [
      "--import",
      "tsx",
      "scripts/generators/_.ts",
    ],
  },
  {
    name: "Nuxt configuration",
    args: [
      "node_modules/@nuxt/cli/bin/nuxi.mjs",
      "prepare",
      "--dotenv",
      ".env.example",
    ],
  },
  {
    name: "Application, server, shared code and root tooling",
    args: [
      "node_modules/vue-tsc/bin/vue-tsc.js",
      "--build",
      "--force",
      "--pretty",
      "false",
    ],
  },
  {
    name: "Node and Playwright tests",
    args: [
      "node_modules/vue-tsc/bin/vue-tsc.js",
      "--noEmit",
      "--project",
      "tests/tsconfig.json",
    ],
  },
  {
    name: "Nuxt component tests",
    args: [
      "node_modules/vue-tsc/bin/vue-tsc.js",
      "--noEmit",
      "--project",
      "tests/nuxt/tsconfig.json",
    ],
  },
  {
    name: "Production memory tests and tooling",
    args: [
      "node_modules/vue-tsc/bin/vue-tsc.js",
      "--noEmit",
      "--project",
      "tests/memory/tsconfig.json",
    ],
  },
  {
    name: "Development scripts",
    args: [
      "node_modules/typescript/bin/tsc",
      "--noEmit",
      "--project",
      "scripts/tsconfig.json",
    ],
  },
  {
    name: "Documentation configuration and theme",
    args: [
      "node_modules/vue-tsc/bin/vue-tsc.js",
      "--noEmit",
      "--project",
      "docs/tsconfig.json",
    ],
  },
];

/**
 * Check every source context sequentially within a bounded memory footprint.
 *
 * @description
 * Generates Nuxt configuration before checking project references, including
 * the server declarations consumed by client/test contexts. Signals and low
 * available Linux RAM stop only the active owned process group. All listeners
 * and timers are released on success, failure and cancellation.
 *
 * @return Completion after all contexts pass
 */
export default async function () {
  let active: ChildProcess | undefined;
  let failure: Error | undefined;
  let forcedStop: ReturnType<typeof setTimeout> | undefined;

  function __terminate(pid: number, signal: NodeJS.Signals) {
    try {
      process.kill(process.platform === "win32" ? pid : -pid, signal);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "ESRCH") {
        throw error;
      }
    }
  }

  function __stop(error: Error) {
    if (failure) {
      return;
    }
    failure = error;
    const pid = active?.pid;
    if (pid) {
      __terminate(pid, "SIGTERM");
      forcedStop = setTimeout(() => __terminate(pid, "SIGKILL"), 3000);
    }
  }

  function __guard() {
    if (process.platform !== "linux") {
      return;
    }
    try {
      const info = readFileSync("/proc/meminfo", "utf8");
      const value = AVAILABLE_MEMORY.exec(info)?.[1];
      if (!value) {
        throw new Error("MemAvailable is missing from /proc/meminfo");
      }
      if (Number(value) < MIN_AVAILABLE_KIB) {
        __stop(new Error("Type checking stopped: available RAM below 2 GiB"));
      }
    } catch (error) {
      __stop(
        new Error("Cannot check available RAM", {
          cause: error,
        }),
      );
    }
  }

  const interrupt = () => __stop(new Error("Type checking interrupted"));
  process.once("SIGINT", interrupt);
  process.once("SIGTERM", interrupt);
  const interval = setInterval(__guard, 1000);
  async function __run(index = 0): Promise<void> {
    const step = STEPS[index];
    if (!step) {
      return;
    }
    __guard();
    if (failure) {
      throw failure;
    }
    console.info(`Typecheck: ${step.name}`);
    const child = spawn(
      process.execPath,
      [
        "--max-old-space-size=1536",
        ...step.args,
      ],
      {
        cwd: ROOT,
        detached: process.platform !== "win32",
        env: {
          ...process.env,
          NUXT_BUILD_DIR: ".nuxt",
        },
        stdio: "inherit",
      },
    );
    active = child;
    await new Promise<void>((resolve, reject) => {
      child.once("error", reject);
      child.once("close", (code, signal) => {
        if (failure) {
          reject(failure);
        } else if (code === 0) {
          resolve();
        } else {
          reject(new Error(`${step.name} failed (${code ?? signal})`));
        }
      });
    });
    active = undefined;
    return __run(index + 1);
  }
  try {
    await __run();
  } finally {
    clearInterval(interval);
    clearTimeout(forcedStop);
    process.removeListener("SIGINT", interrupt);
    process.removeListener("SIGTERM", interrupt);
  }
}
