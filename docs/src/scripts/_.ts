import type { DefaultTheme } from "vitepress";

const generators_prefix = "generators";

const docsScripts: DefaultTheme.SidebarItem[] = [
  {
    text: "dev",
    collapsed: true,
    link: "/dev/_.md",
    items: [
      {
        text: "rmDB",
        link: "/dev/rmDB.md",
      },
    ],
  },
  {
    text: `${generators_prefix}`,
    collapsed: true,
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
      {
        text: "sizes",
        link: `/${generators_prefix}/sizes.md`,
      },
    ],
  },
  {
    text: "other",
    collapsed: true,
    link: "/other/_.md",
    items: [
      {
        text: "statistics",
        link: "/other/statistics.md",
      },
    ],
  },
];
export default docsScripts;
