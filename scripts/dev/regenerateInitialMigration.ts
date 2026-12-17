import { execFileSync } from "node:child_process";
import {
  appendFileSync,
  existsSync,
  readdirSync,
  readFileSync,
  rmSync,
} from "node:fs";
import { relative, resolve } from "node:path";
import process from "node:process";

import { USER_GROUP_IDS } from "../../shared/constants/userGroups.js";

const ROOT_DIRECTORY = process.cwd();
const DRIZZLE_DIRECTORY = resolve(ROOT_DIRECTORY, "drizzle");
const JOURNAL_PATH = resolve(DRIZZLE_DIRECTORY, "meta/_journal.json");
const EXPECTED_FILES = [
  "0000_init.sql",
  "meta/0000_snapshot.json",
  "meta/_journal.json",
];

type Journal = {
  entries?: {
    idx?: number;
    tag?: string;
  }[];
};

/**
 * List files recursively relative to the Drizzle directory.
 *
 * @param directory - Directory currently being inspected
 * @return Sorted relative file paths
 */
const __listFiles = (directory: string): string[] =>
  readdirSync(directory, {
    withFileTypes: true,
  })
    .flatMap((entry) => {
      const path = resolve(directory, entry.name);
      return entry.isDirectory()
        ? __listFiles(path)
        : [
            relative(DRIZZLE_DIRECTORY, path),
          ];
    })
    .sort((left, right) => (left < right ? -1 : left > right ? 1 : 0));

if (existsSync(DRIZZLE_DIRECTORY)) {
  const files = __listFiles(DRIZZLE_DIRECTORY);
  if (
    JSON.stringify(files) !==
    JSON.stringify(
      EXPECTED_FILES.toSorted((left, right) =>
        left < right ? -1 : left > right ? 1 : 0,
      ),
    )
  ) {
    throw new Error(
      `Refusing to replace drizzle/: expected only the initial migration files, found: ${files.join(", ")}`,
    );
  }

  const journal = JSON.parse(readFileSync(JOURNAL_PATH, "utf8")) as Journal;
  const [entry] = journal.entries ?? [];
  if (
    journal.entries?.length !== 1 ||
    entry?.idx !== 0 ||
    entry.tag !== "0000_init"
  ) {
    throw new Error(
      "Refusing to replace drizzle/: the journal is not a single 0000_init migration",
    );
  }

  rmSync(DRIZZLE_DIRECTORY, {
    recursive: true,
  });
}

execFileSync(
  process.execPath,
  [
    resolve(ROOT_DIRECTORY, "node_modules/drizzle-kit/bin.cjs"),
    "generate",
    "--config=drizzle-dev.config.ts",
    "--name=init",
  ],
  {
    cwd: ROOT_DIRECTORY,
    stdio: "inherit",
  },
);

appendFileSync(
  resolve(DRIZZLE_DIRECTORY, "0000_init.sql"),
  `\n--> statement-breakpoint\nINSERT INTO "groups" ("id", "name") VALUES ('${USER_GROUP_IDS.ADMIN}', 'Administrators');\n`,
);
