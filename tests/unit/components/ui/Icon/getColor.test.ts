import { describe, expect, it } from "vitest";

import type { UiIconProps, UiIconState } from "~~/app/components/ui/Icon/types";

import getColor from "~~/app/components/ui/Icon/__getColor.js";

describe("icon foreground precedence", () => {
  it("inherits the control palette and default state", () => {
    expect(getColor(undefined, "forest")).toBe(
      "var(--plt-forest-surface-text-default)",
    );
  });

  it("uses the configured palette and resting state", () => {
    expect(
      getColor(
        {
          palette: "red",
          state: "focus",
        },
        "neutral",
      ),
    ).toBe("var(--plt-red-surface-text-focus)");
  });

  it.each<UiIconState>([
    "hover",
    "active",
    "focus",
  ])("lets enabled %s override an unfixed resting state", (state) => {
    expect(
      getColor(
        {
          palette: "red",
          state: "disabled",
        },
        "blue",
        state,
      ),
    ).toBe(`var(--plt-red-surface-text-${state})`);
  });

  it.each<UiIconState>([
    "default",
    "hover",
    "active",
    "focus",
  ])("preserves the fixed resting color during %s", (state) => {
    expect(
      getColor(
        {
          palette: "red",
          state: "focus",
          fixedState: true,
        },
        "blue",
        state,
      ),
    ).toBe("var(--plt-red-surface-text-focus)");
    expect(
      getColor(
        {
          fixedState: true,
        },
        "forest",
        state,
      ),
    ).toBe("var(--plt-forest-surface-text-default)");
  });

  it("mutes fixed and unfixed icons with the blocked control palette", () => {
    for (const fixedState of [
      false,
      true,
    ]) {
      expect(
        getColor(
          {
            palette: "red",
            state: "focus",
            fixedState,
          },
          "neutral",
          "disabled",
        ),
      ).toBe("var(--plt-neutral-text-disabled)");
    }
  });

  it("resolves updated palette and state without retaining previous configuration", () => {
    const icon: UiIconProps = {
      icon: "delete",
      state: "focus",
      fixedState: true,
    };
    expect(getColor(icon, "red", "hover")).toBe(
      "var(--plt-red-surface-text-focus)",
    );
    expect(
      getColor(
        {
          ...icon,
          state: "active",
        },
        "blue",
        "hover",
      ),
    ).toBe("var(--plt-blue-surface-text-active)");
    expect(
      getColor(
        {
          ...icon,
          fixedState: false,
        },
        "blue",
        "hover",
      ),
    ).toBe("var(--plt-blue-surface-text-hover)");
  });
  it("uses on-fill colors only when the rendering context supplies a fill", () => {
    const icon = {
      palette: "cobalt" as const,
      state: "focus" as const,
      fixedState: true,
    };
    expect(getColor(icon, "neutral", "hover", true)).toBe(
      "var(--plt-cobalt-text-focus)",
    );
    expect(getColor(icon, "neutral", "hover", false)).toBe(
      "var(--plt-cobalt-surface-text-focus)",
    );
    expect(
      getColor(
        {
          ...icon,
          onFill: true,
        },
        "neutral",
      ),
    ).toBe("var(--plt-cobalt-text-focus)");
    expect(getColor(icon, "neutral", "disabled", true)).toBe(
      "var(--plt-neutral-text-disabled)",
    );
  });
});
