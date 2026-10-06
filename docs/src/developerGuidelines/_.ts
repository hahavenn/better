import type { DefaultTheme } from "vitepress";

export const docsDeveloperGuidelinesBase = "developerGuidelines";

const docsDeveloperGuidelines: DefaultTheme.SidebarItem[] = [
  {
    base: `/${docsDeveloperGuidelinesBase}/css`,
    collapsed: true,
    items: [
      {
        link: "/global.md",
        text: "Global styles",
      },
      {
        link: "/text.md",
        text: "Text",
      },
      {
        link: "/sizes.md",
        text: "Sizes",
      },
      {
        link: "/status.md",
        text: "Status",
      },
      {
        link: "/toast.md",
        text: "Toast colors",
      },
      {
        link: "/transitions.md",
        text: "Transitions",
      },
      {
        link: "/shadows.md",
        text: "Shadows",
      },
      {
        link: "/loading.md",
        text: "Loading visuals",
      },
      {
        link: "/palettes.md",
        text: "Palettes",
      },
      {
        link: "/zIndex.md",
        text: "z-index",
      },
    ],
    text: "CSS",
  },
  {
    link: "/icons.md",
    text: "Icons",
  },
  {
    base: `/${docsDeveloperGuidelinesBase}/api/`,
    collapsed: true,
    items: [
      {
        link: "dev.md",
        text: "/api/dev",
      },
      {
        link: "rules.md",
        text: "Rules",
      },
    ],
    text: "API",
  },
  {
    link: "/entitiesSchemas.md",
    text: "Entities schemas",
  },
];
export default docsDeveloperGuidelines;
