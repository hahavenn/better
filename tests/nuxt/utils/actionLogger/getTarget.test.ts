import { describe, expect, it } from "vitest";

import getTarget from "~/utils/actionLogger/getTarget.js";

describe("get action-log target", () => {
  it("resolves a trimmed target from the closest marked ancestor", () => {
    const button = document.createElement("button");
    const icon = document.createElement("span");
    button.dataset["actionLog"] = "  workspace.delete  ";
    button.append(icon);

    expect(getTarget(icon)).toBe("workspace.delete");
  });

  it("returns null for unmarked and non-element targets", () => {
    expect(getTarget(document.createElement("button"))).toBeNull();
    expect(getTarget(document)).toBeNull();
    expect(getTarget(null)).toBeNull();
  });
});
