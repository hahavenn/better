import process from "node:process";
import type { DefaultTheme, UserConfig } from "vitepress";
import { withMermaid } from "vitepress-plugin-mermaid";

import docsDeveloperGuidelines, {
  docsDeveloperGuidelinesBase,
} from "../src/developerGuidelines/_";
import docsEntities from "../src/entities/_";
import docsProjectStructure, {
  docsProjectStructureBase,
} from "../src/projectStructure/_";
import docsScripts from "../src/scripts/_";
import docsTesting from "../src/testing/_";

const APP_BASE_URL = (
  process.env["BASE_URL"] ?? "http://localhost:3000"
).replace(/\/$/u, "");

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
      pattern: "https://github.com/hahavenn/better/tree/main/docs/:path",
      text: "Edit this page on GitHub",
    },

    lastUpdated: {},

    logo: {
      dark: "/favicon_dark.ico",
      light: "/favicon_light.ico",
    },

    nav: [
      {
        link: APP_BASE_URL,
        target: "_self",
        text: "Back to better",
      },
      {
        link: `${APP_BASE_URL}/swagger`,
        target: "_self",
        text: "Endpoints OpenAPI",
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
        base: `/${docsProjectStructureBase}`,
        collapsed: true,
        items: docsProjectStructure,
        link: "/_.md",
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
    optimizeDeps: {
      include: [
        "fastdom",
        "fastdom/extensions/fastdom-promised.js",
      ],
    },
    server: {
      hmr: {
        clientPort: 3001,
      },
      strictPort: true,
    },
  },
};

export default withMermaid(config);
