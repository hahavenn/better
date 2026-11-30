import { afterEach, describe, expect, it, vi } from "vitest";

import { UUID_V4_REGEX } from "~~/shared/constants/regexes.js";

import createLocalId from "~~/app/utils/createLocalId.js";

afterEach(() => vi.unstubAllGlobals());

describe("browser-owned identifiers", () => {
  it("uses the native generator without loading an ID library", () => {
    const randomUUID = vi.fn(() => "01234567-89ab-4def-8123-456789abcdef");
    vi.stubGlobal("crypto", {
      randomUUID,
    });
    expect(createLocalId()).toBe("01234567-89ab-4def-8123-456789abcdef");
    expect(randomUUID).toHaveBeenCalledOnce();
  });

  it("uses cryptographic bytes with UUID version/variant bits on HTTP origins", () => {
    const getRandomValues = vi.fn((bytes: Uint8Array) => {
      bytes.fill(255);
      return bytes;
    });
    vi.stubGlobal("crypto", {
      getRandomValues,
    });
    expect(createLocalId()).toBe("ffffffff-ffff-4fff-bfff-ffffffffffff");
    expect(createLocalId()).toMatch(UUID_V4_REGEX);
    expect(getRandomValues).toHaveBeenCalledTimes(2);
  });

  it("preserves leading zeroes", () => {
    vi.stubGlobal("crypto", {
      getRandomValues: (bytes: Uint8Array) => bytes,
    });
    expect(createLocalId()).toBe("00000000-0000-4000-8000-000000000000");
  });
});
