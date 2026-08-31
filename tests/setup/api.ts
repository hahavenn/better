import type { TestProject } from "vitest/node";

import DbHelper from "../helpers/db/index.js";

export async function setup(project: TestProject) {
  await DbHelper.reset();

  project.onTestsRerun(async () => {
    await DbHelper.reset();
  });
}

export async function teardown() {
  await DbHelper.reset();
}
