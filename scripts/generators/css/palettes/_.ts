import { readFile } from "node:fs/promises";
import { resolve } from "node:path";

import generateColorPalettesType from "./type.ts";
import generateColorEntity from "./entity.ts";
import generatePalettesClasses from "./classes.ts";

export const generateDirectory = resolve(
  process.cwd(),
  "app",
  "constants",
  "color"
);

export const cssVariablesFilePath = resolve(
  process.cwd(),
  "app",
  "assets",
  "css",
  "colors",
  "index.css"
);

export const cssMainFileDirectoryPath = resolve(
  process.cwd(),
  "app",
  "assets",
  "css"
);

export const cssMainFilePath = resolve(cssMainFileDirectoryPath, "main.css");

export default async function runPalettesGenerators() {
  const cssContent = await readFile(cssVariablesFilePath, "utf-8");

  // const cssVars = cssContent.match(
  //   /--plt-[a-zA-Z]+-[a-zA-Z]+-[a-zA-Z]+-[a-zA-Z]+/g
  // );
  // console.log("cssVars", cssVars);

  const palettes = [...cssContent.matchAll(/\/\*(.*?)\*\//g)]
    ?.map((m) => m[1]?.trim())
    .filter((p) => p !== undefined);
  // console.log("palettes", palettes);

  const themes = [
    ...new Set(
      [
        ...cssContent.matchAll(
          /--plt-[a-zA-Z]+-[a-zA-Z]+-([a-zA-Z]+)-[a-zA-Z]+/g
        ),
      ].map((match) => match[1])
    ),
  ].filter((t) => t !== undefined);
  // console.log("themes", themes);

  const entities = [
    ...new Set(
      [
        ...cssContent.matchAll(
          /--plt-[a-zA-Z]+-([a-zA-Z]+)-[a-zA-Z]+-[a-zA-Z]+/g
        ),
      ].map((match) => match[1])
    ),
  ].filter((e) => e !== undefined);
  // console.log("entities", entities);

  const states = [
    ...new Set(
      [
        ...cssContent.matchAll(
          /--plt-[a-zA-Z]+-[a-zA-Z]+-[a-zA-Z]+-([a-zA-Z]+)/g
        ),
      ].map((match) => match[1])
    ),
  ].filter((s) => s !== undefined);
  // console.log("states", states);

  await generateColorPalettesType(palettes);
  await generateColorEntity(entities, themes, states, palettes);
  await generatePalettesClasses(entities, themes, states, palettes);
}
