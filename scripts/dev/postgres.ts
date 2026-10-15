import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import process from "node:process";

const DATABASES = {
  dev: "better_dev",
  test: "better_test",
} as const;
const PORT = "5433";
const USER = "better";

const ROOT_DIRECTORY = process.cwd();
const POSTGRES_DIRECTORY = resolve(ROOT_DIRECTORY, ".postgres");
const DATA_DIRECTORY = resolve(POSTGRES_DIRECTORY, "data");
const SOCKET_DIRECTORY = resolve(POSTGRES_DIRECTORY, "socket");
const LOG_PATH = resolve(POSTGRES_DIRECTORY, "postgres.log");

type DatabaseTarget = keyof typeof DATABASES;

const action = process.argv[2];

const pgBinDirectory = execFileSync(
  "pg_config",
  [
    "--bindir",
  ],
  {
    encoding: "utf8",
  },
).trim();

const pgBinary = (name: string) => resolve(pgBinDirectory, name);
const databaseUrl = (target: DatabaseTarget) =>
  `postgresql://${USER}@127.0.0.1:${PORT}/${DATABASES[target]}`;

const run = (command: string, args: string[], env = process.env) => {
  execFileSync(command, args, {
    cwd: ROOT_DIRECTORY,
    env,
    stdio: "inherit",
  });
};

const initializeCluster = () => {
  mkdirSync(POSTGRES_DIRECTORY, {
    recursive: true,
  });
  mkdirSync(SOCKET_DIRECTORY, {
    recursive: true,
  });

  try {
    readFileSync(resolve(DATA_DIRECTORY, "PG_VERSION"));
  } catch {
    run(pgBinary("initdb"), [
      "--auth=trust",
      "--encoding=UTF8",
      "--no-locale",
      `--pgdata=${DATA_DIRECTORY}`,
      `--username=${USER}`,
    ]);
  }
};

const isRunning = () =>
  spawnSync(
    pgBinary("pg_ctl"),
    [
      `--pgdata=${DATA_DIRECTORY}`,
      "status",
    ],
    {
      stdio: "ignore",
    },
  ).status === 0;

const startCluster = () => {
  initializeCluster();

  if (isRunning()) {
    return;
  }

  run(pgBinary("pg_ctl"), [
    `--pgdata=${DATA_DIRECTORY}`,
    `--log=${LOG_PATH}`,
    "--options",
    `-p ${PORT} -k ${SOCKET_DIRECTORY} -h 127.0.0.1`,
    "--wait",
    "start",
  ]);
};

const stopCluster = () => {
  if (!isRunning()) {
    return;
  }

  run(pgBinary("pg_ctl"), [
    `--pgdata=${DATA_DIRECTORY}`,
    "--wait",
    "stop",
  ]);
};

const postgresArgs = (database = "postgres") => [
  "--host=127.0.0.1",
  `--port=${PORT}`,
  `--username=${USER}`,
  `--dbname=${database}`,
];

const databaseExists = (target: DatabaseTarget) => {
  const result = execFileSync(
    pgBinary("psql"),
    [
      ...postgresArgs(),
      "--tuples-only",
      "--no-align",
      "--command",
      `SELECT 1 FROM pg_database WHERE datname = '${DATABASES[target]}'`,
    ],
    {
      encoding: "utf8",
    },
  );

  return result.trim() === "1";
};

const createDatabase = (target: DatabaseTarget) => {
  if (databaseExists(target)) {
    return;
  }

  run(pgBinary("createdb"), [
    "--host=127.0.0.1",
    `--port=${PORT}`,
    `--username=${USER}`,
    DATABASES[target],
  ]);
};

const migrate = (target: DatabaseTarget) => {
  createDatabase(target);
  run(
    process.execPath,
    [
      resolve(ROOT_DIRECTORY, "node_modules/drizzle-kit/bin.cjs"),
      "migrate",
      "--config=drizzle-dev.config.ts",
    ],
    {
      ...process.env,
      DATABASE_URL: databaseUrl(target),
    },
  );
};

const reset = (target: DatabaseTarget) => {
  run(pgBinary("psql"), [
    ...postgresArgs(),
    "--command",
    `SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE datname = '${DATABASES[target]}' AND pid <> pg_backend_pid()`,
  ]);
  run(pgBinary("dropdb"), [
    "--if-exists",
    "--host=127.0.0.1",
    `--port=${PORT}`,
    `--username=${USER}`,
    DATABASES[target],
  ]);
  createDatabase(target);
  migrate(target);
};

const runWithCluster = (callback: () => void) => {
  const startedCluster = !isRunning();

  if (startedCluster) {
    startCluster();
  }

  try {
    callback();
  } finally {
    if (startedCluster) {
      stopCluster();
    }
  }
};

const waitForShutdown = () =>
  new Promise<void>((resolvePromise) => {
    const signals = [
      "SIGHUP",
      "SIGINT",
      "SIGTERM",
    ] as const;

    const finish = () => {
      clearInterval(clusterMonitor);

      for (const signal of signals) {
        process.off(signal, finish);
      }

      resolvePromise();
    };

    for (const signal of signals) {
      process.once(signal, finish);
    }

    const clusterMonitor = setInterval(() => {
      if (!isRunning()) {
        finish();
      }
    }, 1000);
  });

const startAndHold = async (target: DatabaseTarget) => {
  if (isRunning()) {
    throw new Error(
      `The project-local PostgreSQL cluster is already running. Stop the active db:dev or db:test command before starting db:${target}.`,
    );
  }

  startCluster();

  try {
    migrate(target);
    process.stdout.write(
      `${DATABASES[target]} is ready. Keep this process running; press Ctrl+C to stop PostgreSQL.\n`,
    );
    await waitForShutdown();
  } finally {
    stopCluster();
  }
};

switch (action) {
  case "dev": {
    await startAndHold("dev");
    break;
  }
  case "test": {
    await startAndHold("test");
    break;
  }
  case "migrate-dev": {
    runWithCluster(() => migrate("dev"));
    break;
  }
  case "migrate-test": {
    runWithCluster(() => migrate("test"));
    break;
  }
  case "reset-dev": {
    runWithCluster(() => reset("dev"));
    break;
  }
  case "reset-test": {
    runWithCluster(() => reset("test"));
    break;
  }
  case "stop": {
    stopCluster();
    break;
  }
  default: {
    throw new TypeError(
      "Expected one of: dev, test, migrate-dev, migrate-test, reset-dev, reset-test, stop",
    );
  }
}
