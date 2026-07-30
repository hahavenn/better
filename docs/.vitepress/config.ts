import { type DefaultTheme, type UserConfig } from "vitepress";

import { withMermaid } from "vitepress-plugin-mermaid";

import docsEntities from "../src/entities/_";
import docsScripts from "../src/scripts/_";
import docsTesting from "../src/testing/_";
import docsDeveloperGuidelines, {
  docsDeveloperGuidelinesBase,
} from "../src/developerGuidelines/_";
import docsProjectStructure, {
  docsProjectStructureBase,
} from "../src/projectStructure/_";

const config: UserConfig<DefaultTheme.Config> = {
  srcDir: "./src",
  outDir: "../public/docs",

  title: "better docs",
  description: "docs to work with better",

  base: "/docs/",

  lastUpdated: true,

  head: [["link", { rel: "icon", href: "/docs/favicon_light.ico" }]],

  themeConfig: {
    logo: {
      light: "/favicon_light.ico",
      dark: "/favicon_dark.ico",
    },

    nav: [
      {
        text: "Back to better",
        link: process.argv[process.argv.length - 1]!,
        target: "_self",
      },
      {
        text: "Endpoints OpenAPI",
        link: `${process.argv[process.argv.length - 1]!}/swagger`,
        target: "_self",
      },
    ],

    socialLinks: [
      { icon: "github", link: "https://github.com/hahavenn" },
      { icon: "telegram", link: "https://t.me/hahavenn" },
      { icon: "gmail", link: "mailto:hahavenn@gmail.com" },
    ],

    lastUpdated: {},

    siteTitle: "better docs",

    sidebar: [
      {
        text: "Project structure",
        base: `/${docsProjectStructureBase}`,
        link: `/_.md`,
        collapsed: true,
        items: docsProjectStructure,
      },
      {
        text: "Developer guidelines",
        base: `/${docsDeveloperGuidelinesBase}`,
        collapsed: true,
        items: docsDeveloperGuidelines,
      },
      {
        text: "Logs",
        link: "/logs.md",
      },
      {
        text: "package.json scripts",
        link: "/packageJsonScripts",
      },
      {
        text: "Entities",
        base: "/entities",
        collapsed: true,
        items: docsEntities,
      },
      {
        text: "Testing",
        collapsed: true,
        items: docsTesting,
      },
      {
        text: "Scripts",
        base: "/scripts",
        collapsed: true,
        items: docsScripts,
      },
    ],

    editLink: {
      pattern: "https://github.com/hahavenn/better/tree/main/docs/:path",
      text: "Edit this page on GitHub",
    },

    search: {
      provider: "local",
    },

    outline: {
      level: [2, 6],
    },
  },

  markdown: {
    toc: {
      level: [2, 3, 4, 5, 6],
    },
  },

  ignoreDeadLinks: "localhostLinks",
};

export default withMermaid(config);
