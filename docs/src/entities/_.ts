import type { DefaultTheme } from "vitepress";

const WORKSPACES_PREFIX = "workspaces";

const docsEntities: DefaultTheme.SidebarItem[] = [
  {
    link: "/user.md",
    text: "User",
  },
  {
    collapsed: true,
    items: [
      {
        link: `/${WORKSPACES_PREFIX}/schemas.md`,
        text: "Schemas and data shapes",
      },
      {
        link: `/${WORKSPACES_PREFIX}/lifecycle.md`,
        text: "Lifecycle",
      },
      {
        link: `/${WORKSPACES_PREFIX}/settings.md`,
        text: "Settings",
      },
      {
        link: `/${WORKSPACES_PREFIX}/workspaceTypes.md`,
        text: "Workspace types",
      },
      {
        link: `/${WORKSPACES_PREFIX}/frontend.md`,
        text: "Frontend",
      },
      {
        collapsed: true,
        items: [
          {
            link: `/${WORKSPACES_PREFIX}/notes/forUsers.md`,
            text: "For users",
          },
          {
            link: `/${WORKSPACES_PREFIX}/notes/frontend.md`,
            text: "Frontend",
          },
          {
            link: `/${WORKSPACES_PREFIX}/notes/note.md`,
            text: "Note",
          },
          {
            link: `/${WORKSPACES_PREFIX}/notes/noteValue.md`,
            text: "Note value",
          },
        ],
        link: `/${WORKSPACES_PREFIX}/notes/_.md`,
        text: "Notes",
      },
    ],
    link: `/${WORKSPACES_PREFIX}/_.md`,
    text: "Workspaces",
  },
];
export default docsEntities;
