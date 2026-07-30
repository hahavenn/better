import type { DefaultTheme } from "vitepress";

export const docsDeveloperGuidelinesBase = "developerGuidelines";

const docsDeveloperGuidelines: DefaultTheme.SidebarItem[] = [
  {
    text: "CSS",
    base: `/${docsDeveloperGuidelinesBase}/css`,
    collapsed: true,
    items: [
      {
        text: "Text",
        link: "/text.md",
      },
      {
        text: "Sizes",
        link: "/sizes.md",
      },
      {
        text: "Status",
        link: "/status.md",
      },
      {
        text: "Transitions",
        link: "/transitions.md",
      },
      {
        text: "Palettes",
        link: "/palettes.md",
      },
      {
        text: "z-index",
        link: "/zIndex.md",
      },
    ],
  },
  {
    text: "Icons",
    link: "/icons.md",
  },
  {
    text: "API",
    base: `/${docsDeveloperGuidelinesBase}/api/`,
    collapsed: true,
    items: [
      {
        text: "/api/dev",
        link: "dev.md",
      },
      {
        text: "Rules",
        link: "rules.md",
      },
    ],
  },
  {
    text: "Entities schemas",
    link: "/entitiesSchemas.md",
  },
];
export default docsDeveloperGuidelines;
