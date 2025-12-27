import type { DefaultTheme } from "vitepress";

const generators_prefix = "generators";

const docsScripts: DefaultTheme.SidebarItem[] = [
  {
    text: "dev",
    collapsed: false,
    link: "/dev/_.md",
    items: [
      {
        text: "rmDB",
        link: "/dev/rmDB.md",
      },
    ],
  },
  {
    text: "env",
    collapsed: false,
    link: "/env/_.md",
    items: [
      {
        text: "jwtSecret",
        link: "/env/jwtSecret.md",
      },
    ],
  },
  {
    text: `${generators_prefix}`,
    collapsed: false,
    link: `/${generators_prefix}/_.md`,
    items: [
      {
        text: "palettes",
        link: `/${generators_prefix}/palettes.md`,
      },
      {
        text: "icons",
        link: `/${generators_prefix}/icons.md`,
      },
    ],
  },
];
export default docsScripts;
