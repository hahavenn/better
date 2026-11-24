import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import process from "node:process";

import { generateFilePrefix, generateVariableNamePrefix } from "../index.ts";

/**
 * @description Generates color palettes as a TypeScript union.
 * @param palettes - Palette names to include.
 */
async function __generatePalettesType(palettes: string[]) {
  const fileToGenerate = resolve(
    process.cwd(),
    "app",
    "types",
    "color",
    `${generateFilePrefix}Palettes.ts`,
  );

  const formattedPalettes = palettes.map((p) => `"${p}"`).join("|");
  const colorPalettesTypeContent = `export type ${generateVariableNamePrefix}Palettes = ${formattedPalettes};`;

  await mkdir(dirname(fileToGenerate), {
    recursive: true,
  });
  await writeFile(fileToGenerate, colorPalettesTypeContent, "utf-8");

  console.info("Successful generate palettes types ->", fileToGenerate);
}

/**
 * @description Generates color palettes as a readonly array.
 * @param palettes - Palette names to include.
 */
async function __generatePalettesList(palettes: string[]) {
  const toWrite = `export default [${palettes.map((p) => `"${p}"`)}] as const;`;
  await Promise.all(
    [
      "app",
      "shared",
    ].map(async (root) => {
      const fileToGenerate = resolve(
        process.cwd(),
        root,
        "constants",
        "color",
        `${generateFilePrefix}PalettesList.ts`,
      );
      await mkdir(dirname(fileToGenerate), {
        recursive: true,
      });
      await writeFile(fileToGenerate, toWrite, "utf-8");
      console.info("Successful generate palettes list ->", fileToGenerate);
    }),
  );
}

/**
 * @description Generates the default palette constant.
 */
async function __generateDefaultPalette() {
  const fileToGenerate = resolve(
    process.cwd(),
    "app",
    "constants",
    "color",
    `${generateFilePrefix}DefaultPalette.ts`,
  );

  const toWrite = `export default "neutral";`;

  await mkdir(dirname(fileToGenerate), {
    recursive: true,
  });
  await writeFile(fileToGenerate, toWrite, "utf-8");

  console.info("Successful generate default palette ->", fileToGenerate);
}

export default async function () {
  const cssContent = await readFile(
    resolve(process.cwd(), "app", "assets", "colors", "palettes.css"),
    "utf-8",
  );

  const palettes = [
    ...cssContent.matchAll(/\/\*(.*?)\*\//g),
  ]
    .map((m) => m[1]?.trim())
    .filter((p) => p !== undefined);

  await Promise.all([
    __generatePalettesType(palettes),
    __generatePalettesList(palettes),
    __generateDefaultPalette(),
  ]);
}
