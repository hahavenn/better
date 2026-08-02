import type { DefaultTheme } from "vitepress";

export const docsProjectStructureBase = "projectStructure";

const docsProjectStructure: DefaultTheme.SidebarItem[] = [
  {
    link: "/.vscode/_.md",
    text: ".vscode/",
  },
  {
    link: "/app/_.md",
    text: "app/",
  },
  {
    link: "/docs/_.md",
    text: "docs/",
  },
  {
    link: "/i18n/_.md",
    text: "i18n/",
  },
  {
    link: "/logs/_.md",
    text: "logs/",
  },
  {
    link: "/public/_.md",
    text: "public/",
  },
  {
    link: "/scripts/_.md",
    text: "scripts/",
  },
  {
    link: "/server/_.md",
    text: "server/",
  },
  {
    link: "/shared/_.md",
    text: "shared/",
  },
  {
    link: "/tests/_.md",
    text: "tests/",
  },
  {
    link: "/.env.example/_.md",
    text: ".env.example",
  },
  {
    link: "/.gitignore/_.md",
    text: ".gitignore",
  },
  {
    link: "/.nuxtrc/_.md",
    text: ".nuxtrc",
  },
  {
    link: "/.prettierignore/_.md",
    text: ".prettierignore",
  },
  {
    link: "/.prettierrc.json/_.md",
    text: ".prettierrc.json",
  },
  {
    link: "/dev.db/_.md",
    text: "dev.db",
  },
  {
    link: "/drizzle-dev.config.ts/_.md",
    text: "drizzle-dev.config.ts",
  },
  {
    link: "/LICENSE/_.md",
    text: "LICENSE",
  },
  {
    link: "/nuxt.config.ts/_.md",
    text: "nuxt.config.ts",
  },
  {
    link: "/package-lock.json/_.md",
    text: "package-lock.json",
  },
  {
    link: "/package.json/_.md",
    text: "package.json",
  },
  {
    link: "/readme.md/_.md",
    text: "readme.md",
  },
  {
    link: "/tsconfig.base.json/_.md",
    text: "tsconfig.base.json",
  },
  {
    link: "/tsconfig.json/_.md",
    text: "tsconfig.json",
  },
  {
    link: "/vitest.config.ts/_.md",
    text: "vitest.config.ts",
  },
];
export default docsProjectStructure;
