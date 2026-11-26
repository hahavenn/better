import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import process from "node:process";

import { generateFilePrefix, generateVariableNamePrefix } from "../index.ts";

export default async function () {
  const cssContent = await readFile(
    resolve(process.cwd(), "app", "assets", "sizes", "index.css"),
    "utf-8",
  );

  const sizes = [
    ...cssContent.matchAll(
      /\/\*\s*([0-9.]+px)\s*\*\/\s*(--s-(0|[1-9]\d*))\s*:\s*([0-9.]+rem)\s*;/g,
    ),
  ].map((m) => m[2]);

  const typesFileToGenerate = resolve(
    process.cwd(),
    "app",
    "types",
    "elements",
    `${generateFilePrefix}Sizes.ts`,
  );
  const typesContent = `export type ${generateVariableNamePrefix}Sizes = ${sizes.map((s) => `"${s}"`).join("|")}`;

  await mkdir(dirname(typesFileToGenerate), {
    recursive: true,
  });
  await writeFile(typesFileToGenerate, typesContent, "utf-8");

  console.info("Successful generate sizes types ->", typesFileToGenerate);
}
