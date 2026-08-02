import { readdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import process from "node:process";

import { generateFilePrefix, generateVariableNamePrefix } from "../index.ts";

export default async function () {
  function createIconName(i: string) {
    return i
      .replace(".vue", "")
      .replace(/([a-z])([A-Z])/g, "$1_$2")
      .replace(/([A-Z]+)/g, "$1")
      .toLowerCase();
  }

  const iconsDir = resolve(
    process.cwd(),
    "app",
    "components",
    "ui",
    "Icon",
    "icons",
  );
  const pathToGenerate = resolve(iconsDir, `${generateFilePrefix}IconsData.ts`);

  const icons = (await readdir(iconsDir)).filter((f) => f.includes(".vue"));

  const contentToWrite = [
    'import { defineAsyncComponent } from "vue";',
    "\n",
    "\n",
    `export type ${generateVariableNamePrefix}IconTypes = ${icons.map((i) => `"${createIconName(i)}"`).join("|")};`,
    "\n",
    "\n",
    "export default {",
    "\n\t",
    icons
      .map(
        (i) =>
          `${createIconName(i)}: defineAsyncComponent(() => import("./${i}")),`,
      )
      .join("\n\t"),
    "\n",
    "} as const;",
  ].join("");

  await writeFile(pathToGenerate, contentToWrite, "utf-8");

  // biome-ignore lint/suspicious/noConsole: console allowed in scripts
  console.log("Successful generate icon map ->", pathToGenerate);
}
