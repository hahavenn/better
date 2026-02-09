import { readdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";

import { generateFilePrefix, generateVariableNamePrefix } from "../index.ts";

export default async function() {
  const iconsDir = resolve(
    process.cwd(),
    "app",
    "components",
    "ui",
    "Icon",
    "icons"
  );
  const pathToGenerate = resolve(iconsDir, `${generateFilePrefix}IconsData.ts`);

  const icons = (await readdir(iconsDir)).filter((f) => f.includes(".vue"));

  const contentToWrite = [
    `export type ${generateVariableNamePrefix}IconTypes = ${icons.map((i) => `"${
      i
      .replace(".vue", "")
      .replace(/([a-z])([A-Z])/g, '$1_$2')
      .replace(/([A-Z]+)/g, '$1')
      .toLowerCase()
    }"`).join("|")};`,
    "\n",
    "\n",
    "export default {",
    "\n\t",
    icons
      .map(
        (i) =>`${
          i
          .replace(".vue", "")
          .replace(/([a-z])([A-Z])/g, '$1_$2')
          .replace(/([A-Z]+)/g, '$1')
          .toLowerCase()
        }: defineAsyncComponent(() => import("./${i}")),`
      )
      .join("\n\t"),
    "\n",
    "} as const;",
  ].join("");

  await writeFile(pathToGenerate, contentToWrite, "utf-8");

  console.log("Successful generate icon map ->", pathToGenerate);
}
