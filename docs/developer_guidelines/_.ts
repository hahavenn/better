import type { DefaultTheme } from "vitepress";

export const docsDeveloperGuidelinesBase = "developer_guidelines";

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
    ],
  },
  {
    text: "Icons",
    link: "/icons.md",
  },
];
export default docsDeveloperGuidelines;
