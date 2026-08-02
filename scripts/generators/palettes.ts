import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import process from "node:process";

import { generateFilePrefix, generateVariableNamePrefix } from "../index.ts";

/**
 * Generates color palettes as types
 */
async function g1(palettes: string[]) {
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

  // biome-ignore lint/suspicious/noConsole: console allowed in scripts
  console.log("Successful generate palettes types ->", fileToGenerate);
}

/**
 * Generates color palettes as array
 */
async function g2(palettes: string[]) {
  const fileToGenerate = resolve(
    process.cwd(),
    "app",
    "constants",
    "color",
    `${generateFilePrefix}PalettesList.ts`,
  );

  const toWrite = `export default [${palettes.map((p) => `"${p}"`)}] as const;`;

  await mkdir(dirname(fileToGenerate), {
    recursive: true,
  });
  await writeFile(fileToGenerate, toWrite, "utf-8");

  // biome-ignore lint/suspicious/noConsole: console allowed in scripts
  console.log("Successful generate palettes list ->", fileToGenerate);
}

/**
 * Generates default palette
 */
async function g3() {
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

  // biome-ignore lint/suspicious/noConsole: console allowed in scripts
  console.log("Successful generate default palette ->", fileToGenerate);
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
    g1(palettes),
    g2(palettes),
    g3(),
  ]);
}
