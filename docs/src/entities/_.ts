import type { DefaultTheme } from "vitepress";

const SPACES_PREFIX = "spaces";

const docsEntities: DefaultTheme.SidebarItem[] = [
  {
    link: "/user.md",
    text: "User",
  },
  {
    collapsed: true,
    items: [
      {
        link: `/${SPACES_PREFIX}/schemas.md`,
        text: "Schemas and data shapes",
      },
      {
        link: `/${SPACES_PREFIX}/lifecycle.md`,
        text: "Lifecycle",
      },
      {
        link: `/${SPACES_PREFIX}/settings.md`,
        text: "Settings",
      },
      {
        link: `/${SPACES_PREFIX}/spaceTypes.md`,
        text: "Space types",
      },
      {
        link: `/${SPACES_PREFIX}/frontend.md`,
        text: "Frontend",
      },
      {
        collapsed: true,
        items: [
          {
            link: `/${SPACES_PREFIX}/notes/forUsers.md`,
            text: "For users",
          },
          {
            link: `/${SPACES_PREFIX}/notes/frontend.md`,
            text: "Frontend",
          },
          {
            link: `/${SPACES_PREFIX}/notes/note.md`,
            text: "Note",
          },
          {
            link: `/${SPACES_PREFIX}/notes/noteValue.md`,
            text: "Note value",
          },
        ],
        link: `/${SPACES_PREFIX}/notes/_.md`,
        text: "Notes",
      },
    ],
    link: `/${SPACES_PREFIX}/_.md`,
    text: "Spaces",
  },
];
export default docsEntities;
