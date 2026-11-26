import process from "node:process";

import runTypeChecks from "./utils/runTypeChecks.js";

try {
  await runTypeChecks();
} catch (error) {
  console.error(error);
  process.exitCode = 1;
}
