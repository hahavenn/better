import type { DefaultTheme } from "vitepress";

const GENERATORS_PREFIX = "generators";

const docsScripts: DefaultTheme.SidebarItem[] = [
  {
    collapsed: true,
    items: [
      {
        link: "/dev/postgres.md",
        text: "PostgreSQL",
      },
    ],
    link: "/dev/_.md",
    text: "dev",
  },
  {
    collapsed: true,
    items: [
      {
        link: `/${GENERATORS_PREFIX}/palettes.md`,
        text: "Palettes",
      },
      {
        link: `/${GENERATORS_PREFIX}/icons.md`,
        text: "Icons",
      },
      {
        link: `/${GENERATORS_PREFIX}/sizes.md`,
        text: "Sizes",
      },
    ],
    link: `/${GENERATORS_PREFIX}/_.md`,
    text: "Generators",
  },
];
export default docsScripts;
