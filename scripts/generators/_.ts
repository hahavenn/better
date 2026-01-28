import runPalettesGenerators from "./palettes.ts";
import runIconsTypeGenerator from "./icons.ts";

/**
 * @todo make auto import for generators and run them
 */

const generatorsToRun = [runPalettesGenerators, runIconsTypeGenerator];

generatorsToRun.forEach((g) => g());
