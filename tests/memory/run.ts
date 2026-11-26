import { type ChildProcess, spawn, spawnSync } from "node:child_process";
import { once } from "node:events";
import { createWriteStream } from "node:fs";
import { mkdtemp, readFile, writeFile } from "node:fs/promises";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import process from "node:process";
import { setTimeout as delay } from "node:timers/promises";

const ROOT = process.cwd();
const AVAILABLE_MEMORY_REGEX = /MemAvailable:\s+(\d+)/;
const DIRECTORY = await mkdtemp(join(tmpdir(), "better-memory-"));
const children = new Set<ChildProcess>();
const abort = new AbortController();
const pgBin = spawnSync(
  "pg_config",
  [
    "--bindir",
  ],
  {
    encoding: "utf8",
  },
);
if (pgBin.status !== 0) {
  throw new Error("PostgreSQL tools must be installed (pg_config --bindir).");
}
const __pg = (name: string) => join(pgBin.stdout.trim(), name);

/**
 * Allocate an unused loopback port without touching existing services.
 *
 * @return Port selected by the operating system
 */
async function __port() {
  const socket = createServer();
  socket.listen(0, "127.0.0.1");
  await once(socket, "listening");
  const address = socket.address();
  if (!address || typeof address === "string") {
    throw new Error("Could not allocate a loopback port");
  }
  await new Promise<void>((done) => socket.close(() => done()));
  return address.port;
}

const databasePort = await __port();
const appPort = await __port();
const probePort = await __port();
const env = {
  ...process.env,
  DEBUG: "",
  NODE_ENV: "production",
  NUXT_TELEMETRY_DISABLED: "1",
  HOST: "127.0.0.1",
  PORT: String(appPort),
  BASE_URL: `http://localhost:${appPort}/`,
  SERVER_BASE_URL: `http://localhost:${appPort}`,
  DATABASE_URL: `postgresql://better@127.0.0.1:${databasePort}/better_memory`,
  BETTER_FILES_DIRECTORY: join(DIRECTORY, "files"),
  NUXT_APP_SECRET: "memory-suite-only-secret-at-least-32-characters",
  NUXT_PUBLIC_ACTION_LOGGER_ENABLED: "false",
  BETTER_MEMORY_DIRECTORY: DIRECTORY,
  BETTER_MEMORY_PROBE_PORT: String(probePort),
};

/**
 * Run an owned child with a separate process group and persistent log.
 *
 * @param command - Installed executable
 * @param args - Literal executable arguments
 * @param name - Diagnostic log name
 * @return Child and its completion promise
 */
function __start(command: string, args: string[], name: string) {
  abort.signal.throwIfAborted();
  const log = createWriteStream(join(DIRECTORY, `${name}.log`));
  const child = spawn(command, args, {
    cwd: ROOT,
    env,
    detached: true,
    stdio: [
      "ignore",
      "pipe",
      "pipe",
    ],
  });
  children.add(child);
  child.stdout?.pipe(log, {
    end: false,
  });
  child.stderr?.pipe(log, {
    end: false,
  });
  if (name === "playwright") {
    child.stdout?.pipe(process.stdout);
    child.stderr?.pipe(process.stderr);
  }
  const done = new Promise<void>((resolveChild, rejectChild) => {
    child.once("error", (error) => {
      children.delete(child);
      log.end();
      rejectChild(error);
    });
    child.once("exit", (code, signal) => {
      children.delete(child);
      log.end();
      if (code === 0) {
        resolveChild();
      } else {
        rejectChild(
          new Error(
            `${name} exited with ${code ?? signal}; see ${DIRECTORY}/${name}.log`,
          ),
        );
      }
    });
  });
  // Long-lived servers may fail while another operation is awaited.
  done.catch(() => undefined);
  return {
    child,
    done,
  };
}

/**
 * Stop only this suite's child process group, including browser descendants.
 *
 * @param child - Owned process
 */
function __terminate(child: ChildProcess) {
  if (child.pid && child.exitCode === null) {
    try {
      process.kill(-child.pid, "SIGTERM");
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "ESRCH") {
        throw error;
      }
    }
  }
}

/**
 * Wait for the owned production application without accepting error pages.
 *
 * @param remaining - Bounded readiness attempts
 */
async function __ready(remaining = 120): Promise<void> {
  abort.signal.throwIfAborted();
  try {
    const response = await fetch(`${env.SERVER_BASE_URL}/en`, {
      signal: AbortSignal.timeout(1000),
    });
    await response.text();
    if (response.ok) {
      return;
    }
  } catch {
    // Startup is retried within the bounded readiness window.
  }
  if (remaining === 0) {
    throw new Error("Production application readiness timed out");
  }
  await delay(500, undefined, {
    signal: abort.signal,
  });
  return __ready(remaining - 1);
}

const __stop = () => {
  abort.abort(new Error("Memory suite interrupted"));
  children.forEach(__terminate);
};
process.once("SIGINT", __stop);
process.once("SIGTERM", __stop);
let guarding = false;
const guard = setInterval(() => {
  if (guarding) {
    return;
  }
  guarding = true;
  readFile("/proc/meminfo", "utf8")
    .then((info) => {
      const available = Number(AVAILABLE_MEMORY_REGEX.exec(info)?.[1]);
      if (available > 0 && available < 2 * 1024 * 1024) {
        console.error("Stopping memory suite: available RAM below 2 GiB");
        __stop();
      }
    })
    .catch(() => undefined)
    .finally(() => {
      guarding = false;
    });
}, 1000);
let databaseStarted = false;
try {
  console.info(`Memory suite artifacts: ${DIRECTORY}`);
  await __start(
    __pg("initdb"),
    [
      "-D",
      join(DIRECTORY, "pg"),
      "-U",
      "better",
      "--auth=trust",
      "--no-locale",
      "--encoding=UTF8",
    ],
    "initdb",
  ).done;
  databaseStarted = true;
  await __start(
    __pg("pg_ctl"),
    [
      "-D",
      join(DIRECTORY, "pg"),
      "-l",
      join(DIRECTORY, "postgres.log"),
      "-o",
      `-p ${databasePort} -h 127.0.0.1 -k ${DIRECTORY}`,
      "-w",
      "start",
    ],
    "postgres-start",
  ).done;
  await __start(
    __pg("createdb"),
    [
      "-h",
      "127.0.0.1",
      "-p",
      String(databasePort),
      "-U",
      "better",
      "better_memory",
    ],
    "createdb",
  ).done;
  await __start(
    process.execPath,
    [
      "node_modules/drizzle-kit/bin.cjs",
      "migrate",
      "--config=drizzle-dev.config.ts",
    ],
    "migrate",
  ).done;
  await __start(
    "npm",
    [
      "run",
      "scripts:generators",
    ],
    "generators",
  ).done;
  await __start(
    process.execPath,
    [
      "--max-old-space-size=2048",
      "--import",
      "tsx",
      "tests/memory/build.ts",
    ],
    "build",
  ).done;
  const server = __start(
    process.execPath,
    [
      "--expose-gc",
      "--import",
      resolve("tests/memory/probe.ts"),
      join(DIRECTORY, "output/server/index.mjs"),
    ],
    "server",
  );
  await Promise.race([
    __ready(),
    server.done.then(() => {
      throw new Error("Server exited before readiness");
    }),
  ]);
  await __start(
    process.execPath,
    [
      "node_modules/@playwright/test/cli.js",
      "test",
      "--config=playwright.memory.config.ts",
      ...process.argv.slice(2),
      "--workers=1",
    ],
    "playwright",
  ).done;
  abort.signal.throwIfAborted();
  await writeFile(
    join(DIRECTORY, "result.json"),
    JSON.stringify({
      status: "passed",
    }),
  );
} catch (error) {
  console.error(error);
  await writeFile(
    join(DIRECTORY, "result.json"),
    JSON.stringify({
      status: "failed",
      error: String(error),
    }),
  );
  process.exitCode = 1;
} finally {
  abort.abort(new Error("Memory suite cleanup"));
  clearInterval(guard);
  children.forEach(__terminate);
  await delay(5000);
  for (const child of children) {
    if (child.pid) {
      try {
        process.kill(-child.pid, "SIGKILL");
      } catch {
        // The owned group already exited after SIGTERM.
      }
    }
  }
  if (databaseStarted) {
    const stopped = spawnSync(
      __pg("pg_ctl"),
      [
        "-D",
        join(DIRECTORY, "pg"),
        "-m",
        "fast",
        "-w",
        "stop",
      ],
      {
        encoding: "utf8",
        timeout: 15_000,
      },
    );
    await writeFile(
      join(DIRECTORY, "postgres-stop.log"),
      `${stopped.stdout}${stopped.stderr}`,
    );
    if (stopped.status !== 0) {
      process.exitCode = 1;
      await writeFile(
        join(DIRECTORY, "result.json"),
        JSON.stringify({
          status: "failed",
          error: "Temporary PostgreSQL cleanup failed",
        }),
      );
      console.error(`Temporary PostgreSQL cleanup failed; see ${DIRECTORY}`);
    }
  }
  process.removeListener("SIGINT", __stop);
  process.removeListener("SIGTERM", __stop);
}
