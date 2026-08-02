import type { DefaultTheme } from "vitepress";

const WORKSPACES_PREFIX = "workspaces";

const docsEntities: DefaultTheme.SidebarItem[] = [
  {
    link: "/goal.md",
    text: "Goal",
  },
  {
    link: "/user.md",
    text: "User",
  },
  {
    items: [
      {
        link: `/${WORKSPACES_PREFIX}/notes.md`,
        text: "Notes",
      },
    ],
    link: `/${WORKSPACES_PREFIX}/_.md`,
    text: "Workspaces",
  },
];
export default docsEntities;
