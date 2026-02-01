import { readdir } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const files = await readdir(__dirname);

for (const file of files.filter((file) => file !== "_.ts")) {
  const module = await import(join(__dirname, file));
  await module.default();
}