import { defineConfig } from "drizzle-kit";

export default defineConfig({
  dbCredentials: {
    url: "file:dev.db",
  },
  dialect: "sqlite",
  schema: "server/db/schemas",

  strict: true,
  verbose: true,
});
