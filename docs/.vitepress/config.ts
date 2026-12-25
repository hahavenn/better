import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import type { DefaultTheme, UserConfig } from "vitepress";

import docsDeveloperGuidelines, {
  docsDeveloperGuidelinesBase,
} from "../src/developerGuidelines/_";
import docsEntities from "../src/entities/_";
import docsScripts from "../src/scripts/_";
import docsTesting from "../src/testing/_";

const PROJECT_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const VITE_ALLOWED_DIRECTORIES = [
  resolve(PROJECT_ROOT, "docs"),
  resolve(PROJECT_ROOT, "node_modules"),
  resolve(PROJECT_ROOT, "tests/playwright/screenshots"),
];

const config: UserConfig<DefaultTheme.Config> = {
  base: "/docs/",
  description: "docs to work with better",

  head: [
    [
      "link",
      {
        href: "/docs/favicon_light.ico",
        rel: "icon",
      },
    ],
  ],

  ignoreDeadLinks: "localhostLinks",

  lastUpdated: true,

  markdown: {
    toc: {
      level: [
        2,
        3,
        4,
        5,
        6,
      ],
    },
  },
  outDir: "../public/docs",
  srcDir: "./src",

  themeConfig: {
    editLink: {
      pattern: "https://github.com/hahavenn/better/edit/main/docs/:path",
      text: "Edit this page on GitHub",
    },

    lastUpdated: {},

    logo: {
      dark: "/favicon_dark.ico",
      light: "/favicon_light.ico",
    },

    nav: [
      {
        component: "AppNavLink",
        props: {
          href: "/",
          text: "Back to better",
        },
      },
      {
        component: "AppNavLink",
        props: {
          href: "/swagger",
          text: "Endpoints OpenAPI",
        },
      },
    ],

    outline: {
      level: [
        2,
        6,
      ],
    },

    search: {
      provider: "local",
    },

    sidebar: [
      {
        text: "Administration",
        link: "/administration/_.md",
        collapsed: true,
        items: [
          {
            text: "Storage",
            link: "/administration/storage.md",
          },
          {
            text: "Logs, feedback and project versions",
            link: "/administration/diagnostics.md",
          },
        ],
      },
      {
        link: "/projectStructure/_.md",
        text: "Project structure",
      },
      {
        base: `/${docsDeveloperGuidelinesBase}`,
        collapsed: true,
        items: docsDeveloperGuidelines,
        text: "Developer guidelines",
      },
      {
        link: "/logs.md",
        text: "Logs",
      },
      {
        link: "/packageJsonScripts",
        text: "package.json scripts",
      },
      {
        base: "/entities",
        collapsed: true,
        items: docsEntities,
        text: "Entities",
      },
      {
        collapsed: true,
        items: docsTesting,
        link: "/testing/_.md",
        text: "Testing",
      },
      {
        base: "/scripts",
        collapsed: true,
        items: docsScripts,
        text: "Scripts",
      },
    ],

    siteTitle: "better docs",

    socialLinks: [
      {
        icon: "github",
        link: "https://github.com/hahavenn",
      },
      {
        icon: "telegram",
        link: "https://t.me/hahavenn",
      },
      {
        icon: "gmail",
        link: "mailto:hahavenn@gmail.com",
      },
    ],
  },

  title: "better docs",

  vite: {
    server: {
      fs: {
        allow: VITE_ALLOWED_DIRECTORIES,
      },
      hmr: {
        clientPort: 3001,
      },
      strictPort: true,
    },
  },
};

export default config;
