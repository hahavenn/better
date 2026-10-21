/// <reference types="vite/client" />

import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

type Messages = Record<string, unknown>;

type ConfiguredLocale =
  | string
  | {
      code: string;
    };

type NuxtConfig = {
  i18n?: {
    locales?: ConfiguredLocale[];
  };
};

const GLOBAL_MESSAGES = import.meta.glob<Messages>(
  "../../../i18n/locales/*.json",
  {
    eager: true,
    import: "default",
  },
);
const LOCAL_MESSAGES = import.meta.glob<Messages>(
  "../../../app/**/*.locales.json",
  {
    eager: true,
    import: "default",
  },
);
const VUE_COMPONENTS = import.meta.glob<string>("../../../app/**/*.vue", {
  eager: true,
  import: "default",
  query: "?raw",
});

const LOCAL_CATALOG_REFERENCE_REGEX = /src="\.\/([^"]+\.locales\.json)"/g;
const LOCAL_CATALOG_SUFFIX_REGEX = /\.locales\.json$/;
const LOCAL_SCOPE_REGEX = /useScope:\s*"local"/;

let configuredLocaleCodes: string[] = [];

beforeAll(async () => {
  vi.stubGlobal("defineNuxtConfig", (nuxtConfig: NuxtConfig) => nuxtConfig);

  const { default: config } = (await import("../../../nuxt.config.js")) as {
    default: NuxtConfig;
  };
  configuredLocaleCodes =
    config.i18n?.locales?.map((locale) =>
      typeof locale === "string" ? locale : locale.code,
    ) ?? [];
});

afterAll(() => {
  vi.unstubAllGlobals();
});

function __compareStrings(first: string, second: string): number {
  return first.localeCompare(second);
}

/**
 * Return the complete sorted leaf-key list of a messages object.
 *
 * @param value - Messages object or nested value to inspect
 * @param prefix - Parent key path accumulated during recursion
 * @return Sorted dot-delimited leaf keys
 */
function getLeafKeys(value: unknown, prefix = ""): string[] {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return [
      prefix,
    ];
  }

  return Object.entries(value)
    .flatMap(([key, child]) =>
      getLeafKeys(child, prefix.length > 0 ? `${prefix}.${key}` : key),
    )
    .toSorted(__compareStrings);
}

/**
 * Return the final file name from a Vite glob path.
 *
 * @param filePath - Relative path returned by `import.meta.glob`
 * @return Final path segment
 */
function getFileName(filePath: string): string {
  return filePath.slice(filePath.lastIndexOf("/") + 1);
}

describe("i18n locale catalogs", () => {
  it("has one matching global messages file per configured locale", () => {
    expect(configuredLocaleCodes.length).toBeGreaterThan(0);
    expect(
      Object.keys(GLOBAL_MESSAGES).map(getFileName).toSorted(__compareStrings),
    ).toEqual(
      configuredLocaleCodes
        .map((locale) => `${locale}.json`)
        .toSorted(__compareStrings),
    );
  });

  it("keeps the same global message structure in every locale", () => {
    const [referenceLocale] = configuredLocaleCodes;
    const referenceMessages = Object.entries(GLOBAL_MESSAGES).find(([path]) =>
      path.endsWith(`/${referenceLocale}.json`),
    )?.[1];

    expect(referenceMessages).toBeDefined();

    const referenceKeys = getLeafKeys(referenceMessages);
    for (const messages of Object.values(GLOBAL_MESSAGES)) {
      expect(getLeafKeys(messages)).toEqual(referenceKeys);
    }
  });

  it("keeps every component-local catalog complete and structurally aligned", () => {
    for (const messages of Object.values(LOCAL_MESSAGES)) {
      expect(Object.keys(messages).toSorted(__compareStrings)).toEqual(
        configuredLocaleCodes.toSorted(__compareStrings),
      );

      const [referenceLocale] = configuredLocaleCodes;
      const referenceKeys = getLeafKeys(messages[referenceLocale ?? ""]);
      for (const locale of configuredLocaleCodes) {
        expect(getLeafKeys(messages[locale])).toEqual(referenceKeys);
      }
    }
  });

  it("connects every component-local catalog to its sibling Vue component", () => {
    for (const catalogPath of Object.keys(LOCAL_MESSAGES)) {
      const componentPath = catalogPath.replace(
        LOCAL_CATALOG_SUFFIX_REGEX,
        ".vue",
      );
      const componentSource = VUE_COMPONENTS[componentPath];
      const catalogFileName = getFileName(catalogPath);

      expect(
        componentSource,
        `${catalogPath} has no sibling Vue component`,
      ).toBeDefined();
      expect(componentSource ?? "").toContain(`src="./${catalogFileName}"`);
      expect(componentSource ?? "").toMatch(LOCAL_SCOPE_REGEX);
    }

    for (const [componentPath, componentSource] of Object.entries(
      VUE_COMPONENTS,
    )) {
      const componentDirectory = componentPath.slice(
        0,
        componentPath.lastIndexOf("/") + 1,
      );
      const catalogReferences = componentSource.matchAll(
        LOCAL_CATALOG_REFERENCE_REGEX,
      );

      for (const reference of catalogReferences) {
        const catalogFileName = reference[1];
        expect(
          Object.hasOwn(
            LOCAL_MESSAGES,
            `${componentDirectory}${catalogFileName}`,
          ),
          `${componentPath} references a missing local catalog`,
        ).toBe(true);
      }
    }
  });
});
