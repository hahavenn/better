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
    ],
  },
];
export default docsDeveloperGuidelines;
