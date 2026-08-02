import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import process from "node:process";

import { generateFilePrefix, generateVariableNamePrefix } from "../index.ts";

export default async function () {
  const cssContent = await readFile(
    resolve(process.cwd(), "app", "assets", "sizes", "index.css"),
    "utf-8",
  );

  /**
   * Sizes' tuples in format -> `[--s-0, 0rem, 0px]`
   */
  const sizes = [
    ...cssContent.matchAll(
      /(--s-(0|[1-9]\d*))\s*:\s*([0-9.]+rem)\s*;\s*\/\*\s*([0-9.]+px)\s*\*\//g,
    ),
  ].map((m) => [
    m[1],
    m[3],
    m[4],
  ]);

  // Generate type for sizes
  {
    const typesFileToGenerate = resolve(
      process.cwd(),
      "app",
      "types",
      "elements",
      `${generateFilePrefix}Sizes.ts`,
    );
    const typesContent = `export type ${generateVariableNamePrefix}Sizes = ${sizes.map((s) => `"${s[0]}"`).join("|")}`;

    await mkdir(dirname(typesFileToGenerate), {
      recursive: true,
    });
    await writeFile(typesFileToGenerate, typesContent, "utf-8");

    // biome-ignore lint/suspicious/noConsole: console allowed in scripts
    console.log("Successful generate sizes types ->", typesFileToGenerate);
  }

  // Generate size snippets
  {
    const toWrite = [
      "{\n",
      ...sizes
        .map((s) =>
          [
            `\t"${s[1]} <-> ${s[2]}": {\n`,
            `\t\t"scope": "css,typescript,javascript,html,vue",\n`,
            `\t\t"prefix": "${s[0]}",\n`,
            `\t\t"body": "${s[0]}",\n`,
            "\t}",
          ].join(""),
        )
        .join(",\n"),
      "\n}",
    ];

    const snippetsFileToGenerate = resolve(
      process.cwd(),
      ".vscode",
      `${generateFilePrefix}Sizes.code-snippets`,
    );

    await mkdir(dirname(snippetsFileToGenerate), {
      recursive: true,
    });
    await writeFile(snippetsFileToGenerate, toWrite, "utf-8");

    // biome-ignore lint/suspicious/noConsole: console allowed in scripts
    console.log(
      "Successful generate sizes snippets ->",
      snippetsFileToGenerate,
    );
  }
}
