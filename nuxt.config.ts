export default defineNuxtConfig({
  compatibilityDate: "2024-11-01",
  devtools: { enabled: true },

  imports: {
    scan: false,
  },

  app: {
    head: {
      meta: [
        {
          name: "viewport",
          content: "width=device-width, initial-scale=1",
        },
        {
          charset: "utf-8",
        },
      ],
      link: [
        {
          rel: "icon",
          href: "favicon_light.ico",
        },
      ],
      title: "Better",
    },
    rootAttrs: {
      id: "__better",
    },
  },

  devServer: {
    host: process.env["HOST"],
    port: parseInt(process.env["PORT"] ?? "3000"),
  },

  css: ["~/assets/main.css"],

  modules: ["@vueuse/nuxt", "@pinia/nuxt", "@nuxt/test-utils/module", "nuxt-auth-utils", "@nuxtjs/i18n"],

  nitro: {
    typescript: {
      tsConfig: {
        compilerOptions: {
          noEmit: false,
          composite: true,
          allowUnreachableCode: false,
          alwaysStrict: true,
          noFallthroughCasesInSwitch: true,
          noImplicitAny: true,
          noImplicitReturns: true,
          noImplicitThis: true,
          noPropertyAccessFromIndexSignature: true,
          noUncheckedIndexedAccess: true,
          noUnusedLocals: true,
          noUnusedParameters: true,
          strictNullChecks: true,
          strictBindCallApply: true,
          strictBuiltinIteratorReturn: true,
          strictFunctionTypes: true,
          strictPropertyInitialization: true,
          useUnknownInCatchVariables: true,
          removeComments: true,
          allowJs: false,
          allowSyntheticDefaultImports: true,
          erasableSyntaxOnly: true,
          forceConsistentCasingInFileNames: true,
          exactOptionalPropertyTypes: true,
        },
        include: ["../shared/**/*.ts"],
      },
    },

    experimental: {
      openAPI: true,
    },

    openAPI: {
      meta: {
        title: "Better API with swagger",
        description: "API's, that can be used in project",
      },

      production: "prerender",

      ui: {
        swagger: {
          route: "/swagger",
        },
      },
    },
  },

  typescript: {
    sharedTsConfig: {
      compilerOptions: {
        noEmit: false,
        composite: true,
        allowUnreachableCode: false,
        alwaysStrict: true,
        noFallthroughCasesInSwitch: true,
        noImplicitAny: true,
        noImplicitReturns: true,
        noImplicitThis: true,
        noPropertyAccessFromIndexSignature: true,
        noUncheckedIndexedAccess: true,
        noUnusedLocals: true,
        noUnusedParameters: true,
        strictNullChecks: true,
        strictBindCallApply: true,
        strictBuiltinIteratorReturn: true,
        strictFunctionTypes: true,
        strictPropertyInitialization: true,
        useUnknownInCatchVariables: true,
        removeComments: true,
        allowJs: false,
        allowSyntheticDefaultImports: true,
        erasableSyntaxOnly: true,
        forceConsistentCasingInFileNames: true,
        exactOptionalPropertyTypes: true,
      },
      include: ["../shared/**/*.ts"],
    },
    nodeTsConfig: {
      compilerOptions: {
        noEmit: false,
        composite: true,
        allowUnreachableCode: false,
        alwaysStrict: true,
        noFallthroughCasesInSwitch: true,
        noImplicitAny: true,
        noImplicitReturns: true,
        noImplicitThis: true,
        noPropertyAccessFromIndexSignature: true,
        noUncheckedIndexedAccess: true,
        noUnusedLocals: true,
        noUnusedParameters: true,
        strictNullChecks: true,
        strictBindCallApply: true,
        strictBuiltinIteratorReturn: true,
        strictFunctionTypes: true,
        strictPropertyInitialization: true,
        useUnknownInCatchVariables: true,
        removeComments: true,
        allowJs: false,
        allowSyntheticDefaultImports: true,
        erasableSyntaxOnly: true,
        forceConsistentCasingInFileNames: true,
        exactOptionalPropertyTypes: true,
      },
      include: ["../shared/**/*.ts"],
    },
    tsConfig: {
      compilerOptions: {
        noEmit: false,
        composite: true,
        allowUnreachableCode: false,
        alwaysStrict: true,
        noFallthroughCasesInSwitch: true,
        noImplicitAny: true,
        noImplicitReturns: true,
        noImplicitThis: true,
        noPropertyAccessFromIndexSignature: true,
        noUncheckedIndexedAccess: true,
        noUnusedLocals: true,
        noUnusedParameters: true,
        strictNullChecks: true,
        strictBindCallApply: true,
        strictBuiltinIteratorReturn: true,
        strictFunctionTypes: true,
        strictPropertyInitialization: true,
        useUnknownInCatchVariables: true,
        removeComments: true,
        allowJs: false,
        allowSyntheticDefaultImports: true,
        erasableSyntaxOnly: true,
        forceConsistentCasingInFileNames: true,
        exactOptionalPropertyTypes: true,
      },
      include: ["../shared/**/*.ts"],
    },
  },

  runtimeConfig: {
    session: {
      password: process.env["NUXT_SESSION_PASSWORD"] ?? "password-with-at-least-32-characters",
      maxAge: 1 * 60 * 60 * 24,
      cookie: {
        sameSite: true,
        secure: true,
        httpOnly: true,
        maxAge: 1 * 60 * 60 * 24,
      }
    },
  },

  auth: {
    hash: {
      scrypt: {
        keyLength: 64,
      },
    },
  },

  i18n: {
    baseUrl: process.env['BASE_URL']!,
    locales: [
      { 
        code: "en",
        name: "English",
        file: "en.json",
        dir: "ltr",
        isCatchallLocale: true,
        language: "en"
      },
      { 
        code: "ru",
        name: "Русский",
        file: "ru.json",
        language: "ru"
      }
    ],
    defaultLocale: "en",
    strategy: "prefix",

    /** @todo skipSettingLocaleOnNavigate when add transitions for page */

    detectBrowserLanguage: {
      fallbackLocale: "en",
      redirectOn: "root",
      useCookie: true,
      cookieCrossOrigin: false,
      cookieSecure: true,
    },

    bundle: {
      fullInstall: false,
    },

    hmr: true,
  }
});