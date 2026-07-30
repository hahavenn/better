import type { DefaultTheme } from "vitepress";

const WORKSPACES_PREFIX = "workspaces";

const docsEntities: DefaultTheme.SidebarItem[] = [
  {
    text: "Goal",
    link: "/goal.md",
  },
  {
    text: "User",
    link: "/user.md",
  },
  {
    text: "Workspaces",
    link: `/${WORKSPACES_PREFIX}/_.md`,
    items: [
      {
        text: "Notes",
        link: `/${WORKSPACES_PREFIX}/notes.md`,
      },
    ],
  },
];
export default docsEntities;
