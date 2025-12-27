import runPalettesGenerators from "./palettes/index.ts";
import runIconsTypeGenerator from "./icons/index.ts";

/**
 * @todo make auto import for generators and run them
 */

const generatorsToRun = [runPalettesGenerators, runIconsTypeGenerator];

generatorsToRun.forEach((g) => g());
