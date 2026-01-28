import { readdir, readFile } from "node:fs/promises";
import { extname, join, relative } from "node:path";

const EXTENSIONS = new Set([
  ".ts", 
  ".vue", 
  ".json"
]);
const EXCLUDE_DIRS = new Set([
  ".nuxt",
  "node_modules",
  ".git",
  "logs",
  "public",
  "docs/.vitepress/cache"
]);
const EXCLUDE_FILES = new Set([
  "package-lock.json", 
  "dev.db",
  ".nuxtrc",
  "LICENSE"
]);

let totalLines = 0;
let codeLines = 0;

async function walk(dir: string) {
  const entries = await readdir(dir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = join(dir, entry.name);
    const relPath = relative(process.cwd(), fullPath);

    if (entry.isDirectory()) {
      if ([...EXCLUDE_DIRS].some(ex => relPath.startsWith(ex))) continue;
      await walk(fullPath);
    } else if (entry.isFile()) {
      if (EXCLUDE_FILES.has(entry.name)) continue;
      if (!EXTENSIONS.has(extname(entry.name))) continue;
      const content = await readFile(fullPath, "utf8");
      const lines = content.split(/\r?\n/);
      totalLines += lines.length;
      codeLines += lines.filter(line => line.trim().length > 0).length;
    }
  }
}

(async () => {
  await walk(process.cwd());
  console.log(`Code lines without empty: ${codeLines}`);
  console.log(`Code lines with empty:  ${totalLines}`);
})();
