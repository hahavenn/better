import runCssGenerators from "./css/index.ts";
import runIconsTypeGenerator from "./icons/index.ts";

const generatorsToRun = [runCssGenerators, runIconsTypeGenerator];

generatorsToRun.forEach((g) => g());
