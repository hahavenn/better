import type { DefaultTheme } from "vitepress";

const generators_prefix = "generators";

const docsScripts: DefaultTheme.SidebarItem[] = [
  {
    collapsed: true,
    items: [
      {
        link: "/dev/rmDB.md",
        text: "rmDB",
      },
    ],
    link: "/dev/_.md",
    text: "dev",
  },
  {
    collapsed: true,
    items: [
      {
        link: `/${generators_prefix}/palettes.md`,
        text: "palettes",
      },
      {
        link: `/${generators_prefix}/icons.md`,
        text: "icons",
      },
      {
        link: `/${generators_prefix}/sizes.md`,
        text: "sizes",
      },
    ],
    link: `/${generators_prefix}/_.md`,
    text: `${generators_prefix}`,
  },
  {
    collapsed: true,
    items: [
      {
        link: "/other/statistics.md",
        text: "statistics",
      },
    ],
    link: "/other/_.md",
    text: "other",
  },
];
export default docsScripts;
