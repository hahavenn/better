import type { DefaultTheme } from "vitepress";

export const docsProjectStructureBase = "projectStructure";

const docsProjectStructure: DefaultTheme.SidebarItem[] = [
  {
    text: ".vscode/",
    link: "/.vscode/_.md",
  },
  {
    text: "app/",
    link: "/app/_.md",
  },
  {
    text: "docs/",
    link: "/docs/_.md",
  },
  {
    text: "i18n/",
    link: "/i18n/_.md",
  },
  {
    text: "logs/",
    link: "/logs/_.md",
  },
  {
    text: "public/",
    link: "/public/_.md",
  },
  {
    text: "scripts/",
    link: "/scripts/_.md",
  },
  {
    text: "server/",
    link: "/server/_.md",
  },
  {
    text: "shared/",
    link: "/shared/_.md",
  },
  {
    text: "tests/",
    link: "/tests/_.md",
  },
  {
    text: ".env.example",
    link: "/.env.example/_.md",
  },
  {
    text: ".gitignore",
    link: "/.gitignore/_.md",
  },
  {
    text: ".nuxtrc",
    link: "/.nuxtrc/_.md",
  },
  {
    text: ".prettierignore",
    link: "/.prettierignore/_.md",
  },
  {
    text: ".prettierrc.json",
    link: "/.prettierrc.json/_.md",
  },
  {
    text: "dev.db",
    link: "/dev.db/_.md",
  },
  {
    text: "drizzle-dev.config.ts",
    link: "/drizzle-dev.config.ts/_.md",
  },
  {
    text: "LICENSE",
    link: "/LICENSE/_.md",
  },
  {
    text: "nuxt.config.ts",
    link: "/nuxt.config.ts/_.md",
  },
  {
    text: "package-lock.json",
    link: "/package-lock.json/_.md",
  },
  {
    text: "package.json",
    link: "/package.json/_.md",
  },
  {
    text: "readme.md",
    link: "/readme.md/_.md",
  },
  {
    text: "tsconfig.base.json",
    link: "/tsconfig.base.json/_.md",
  },
  {
    text: "tsconfig.json",
    link: "/tsconfig.json/_.md",
  },
  {
    text: "vitest.config.ts",
    link: "/vitest.config.ts/_.md",
  },
];
export default docsProjectStructure;
