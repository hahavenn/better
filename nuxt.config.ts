import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";
import { defineNuxtConfig } from "nuxt/config";

const BUILD_DIR = process.env["NUXT_BUILD_DIR"] ?? ".nuxt";
const ROOT_DIR = fileURLToPath(new URL(".", import.meta.url));

/**
 * Read the root manifest during configuration while packages are installed.
 */
const manifest = JSON.parse(
  readFileSync(resolve(ROOT_DIR, "package.json"), "utf8"),
) as {
  version: string;
  dependencies: Record<string, string>;
  devDependencies: Record<string, string>;
};

/**
 * Snapshot direct packages before deployment strips development dependencies.
 *
 * @param packages - Declared ranges from the project manifest
 * @return Version information for the private administration endpoint
 */
function installedVersions(packages: Record<string, string>) {
  return Object.entries(packages).map(([name, range]) => {
    let installed = "";
    try {
      const data = JSON.parse(
        readFileSync(
          resolve(ROOT_DIR, "node_modules", name, "package.json"),
          "utf8",
        ),
      );
      if (typeof data.version === "string") {
        installed = data.version;
      }
    } catch {
      // Optional platform dependencies can be absent from a build.
    }
    return {
      name,
      range,
      installed,
    };
  });
}

export default defineNuxtConfig({
  app: {
    rootAttrs: {
      id: "__better",
    },
  },
  buildDir: BUILD_DIR,
  compatibilityDate: "2024-11-01",

  css: [
    "~/assets/main.css",
  ],

  debug: false,

  devServer: {
    host: process.env["HOST"],
    https: {
      cert: resolve(ROOT_DIR, ".certs/localhost.pem"),
      key: resolve(ROOT_DIR, ".certs/localhost-key.pem"),
    },
    port: Number.parseInt(process.env["PORT"] ?? "3000", 10),
  },
  devtools: {
    enabled: true,
  },

  i18n: {
    baseUrl: process.env["BASE_URL"] as string,

    bundle: {
      fullInstall: false,
    },
    defaultLocale: "en",

    detectBrowserLanguage: {
      cookieCrossOrigin: false,
      cookieSecure: true,
      fallbackLocale: "en",
      redirectOn: "root",
      useCookie: true,
    },

    hmr: true,
    locales: [
      {
        code: "en",
        dir: "ltr",
        file: "en.json",
        isCatchallLocale: true,
        language: "en",
        name: "English",
      },
      {
        code: "ru",
        file: "ru.json",
        language: "ru",
        name: "Русский",
      },
    ],
    skipSettingLocaleOnNavigate: true,
    strategy: "prefix",
  },

  imports: {
    autoImport: false,
    scan: false,
  },

  modules: [
    "@vueuse/nuxt",
    "@pinia/nuxt",
    "@nuxt/test-utils/module",
    "nuxt-auth-utils",
    "@nuxtjs/i18n",
  ],

  nitro: {
    experimental: {
      openAPI: true,
    },

    openAPI: {
      meta: {
        description: "API's, that can be used in project",
        title: "Better API with swagger",
      },

      production: "prerender",

      ui: {
        swagger: {
          route: "/swagger",
        },
      },
    },
    typescript: {
      tsConfig: {
        compilerOptions: {
          allowJs: false,
          allowSyntheticDefaultImports: true,
          allowUnreachableCode: false,
          alwaysStrict: true,
          composite: true,
          erasableSyntaxOnly: true,
          exactOptionalPropertyTypes: true,
          forceConsistentCasingInFileNames: true,
          declaration: true,
          emitDeclarationOnly: true,
          noEmit: false,
          outDir: resolve(ROOT_DIR, BUILD_DIR, "types/server"),
          rootDir: ROOT_DIR,
          noFallthroughCasesInSwitch: true,
          noImplicitAny: true,
          noImplicitReturns: true,
          noImplicitThis: true,
          noPropertyAccessFromIndexSignature: true,
          noUncheckedIndexedAccess: true,
          noUnusedLocals: true,
          noUnusedParameters: true,
          removeComments: true,
          strictBindCallApply: true,
          strictBuiltinIteratorReturn: true,
          strictFunctionTypes: true,
          strictNullChecks: true,
          strictPropertyInitialization: true,
          useUnknownInCatchVariables: true,
        },
        include: [
          "../shared/**/*.ts",
        ],
      },
    },
  },

  runtimeConfig: {
    projectInfo: {
      version: manifest.version,
      dependencies: installedVersions(manifest.dependencies),
      devDependencies: installedVersions(manifest.devDependencies),
    },
    adminUserId: "",
    appSecret: "",
    public: {
      actionLoggerEnabled: false,
    },
    session: {
      cookie: {
        httpOnly: true,
        maxAge: 1 * 60 * 60 * 24,
        sameSite: true,
        secure: true,
      },
      maxAge: 1 * 60 * 60 * 24,
    },
  },

  typescript: {
    nodeTsConfig: {
      compilerOptions: {
        allowJs: false,
        allowSyntheticDefaultImports: true,
        allowUnreachableCode: false,
        alwaysStrict: true,
        composite: true,
        erasableSyntaxOnly: true,
        exactOptionalPropertyTypes: true,
        forceConsistentCasingInFileNames: true,
        noEmit: true,
        paths: {
          "~~/*": [
            "../*",
          ],
        },
        noFallthroughCasesInSwitch: true,
        noImplicitAny: true,
        noImplicitReturns: true,
        noImplicitThis: true,
        noPropertyAccessFromIndexSignature: true,
        noUncheckedIndexedAccess: true,
        noUnusedLocals: true,
        noUnusedParameters: true,
        removeComments: true,
        strictBindCallApply: true,
        strictBuiltinIteratorReturn: true,
        strictFunctionTypes: true,
        strictNullChecks: true,
        strictPropertyInitialization: true,
        useUnknownInCatchVariables: true,
      },
      references: [
        {
          path: "./tsconfig.server.json",
        },
      ],
      include: [
        "../*.ts",
        "../tests/tags.ts",
      ],
    },
    sharedTsConfig: {
      compilerOptions: {
        allowJs: false,
        allowSyntheticDefaultImports: true,
        allowUnreachableCode: false,
        alwaysStrict: true,
        composite: true,
        erasableSyntaxOnly: true,
        exactOptionalPropertyTypes: true,
        forceConsistentCasingInFileNames: true,
        noEmit: true,
        noFallthroughCasesInSwitch: true,
        noImplicitAny: true,
        noImplicitReturns: true,
        noImplicitThis: true,
        noPropertyAccessFromIndexSignature: true,
        noUncheckedIndexedAccess: true,
        noUnusedLocals: true,
        noUnusedParameters: true,
        removeComments: true,
        strictBindCallApply: true,
        strictBuiltinIteratorReturn: true,
        strictFunctionTypes: true,
        strictNullChecks: true,
        strictPropertyInitialization: true,
        useUnknownInCatchVariables: true,
      },
      include: [
        "../shared/**/*.ts",
      ],
    },
    tsConfig: {
      compilerOptions: {
        allowJs: false,
        allowSyntheticDefaultImports: true,
        allowUnreachableCode: false,
        alwaysStrict: true,
        composite: true,
        erasableSyntaxOnly: true,
        exactOptionalPropertyTypes: true,
        forceConsistentCasingInFileNames: true,
        noEmit: true,
        noFallthroughCasesInSwitch: true,
        noImplicitAny: true,
        noImplicitReturns: true,
        noImplicitThis: true,
        noPropertyAccessFromIndexSignature: true,
        noUncheckedIndexedAccess: true,
        noUnusedLocals: true,
        noUnusedParameters: true,
        removeComments: true,
        strictBindCallApply: true,
        strictBuiltinIteratorReturn: true,
        strictFunctionTypes: true,
        strictNullChecks: true,
        strictPropertyInitialization: true,
        useUnknownInCatchVariables: true,
      },
      references: [
        {
          path: "./tsconfig.server.json",
        },
      ],
      exclude: [
        "../tests/**/*",
      ],
      include: [
        "../shared/**/*.ts",
      ],
    },
  },

  vite: {
    cacheDir: `${BUILD_DIR}/vite`,
    server: {
      proxy: {
        "/docs": {
          changeOrigin: true,
          target: "http://localhost:3001",
          ws: true,
        },
      },
    },
  },
});
