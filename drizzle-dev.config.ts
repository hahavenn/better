/// <reference types="node" />

import process from "node:process";
import { defineConfig } from "drizzle-kit";

export default defineConfig({
  dbCredentials: {
    url:
      process.env["DATABASE_URL"] ??
      "postgresql://better@127.0.0.1:5433/better_dev",
  },
  dialect: "postgresql",
  out: "drizzle",
  schema: "server/db/schemas",

  strict: true,
  verbose: true,
});
