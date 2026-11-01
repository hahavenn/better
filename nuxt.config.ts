import process from "node:process";

const BUILD_DIR = process.env["NUXT_BUILD_DIR"] ?? ".nuxt";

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
      // Secure cookies don't work over plain HTTP, so keep them only for production
      cookieSecure: process.env["NODE_ENV"] === "production",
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
          noEmit: false,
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
    public: {
      actionLoggerEnabled: false,
    },
    session: {
      cookie: {
        httpOnly: true,
        maxAge: 1 * 60 * 60 * 24,
        sameSite: true,
        // Secure cookies don't work over plain HTTP, so keep them only for production
        secure: process.env["NODE_ENV"] === "production",
      },
      maxAge: 1 * 60 * 60 * 24,
      password:
        process.env["NUXT_SESSION_PASSWORD"] ??
        "password-with-at-least-32-characters",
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
        noEmit: false,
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
        noEmit: false,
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
        noEmit: false,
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
