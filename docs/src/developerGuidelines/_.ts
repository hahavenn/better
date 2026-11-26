import type { DefaultTheme } from "vitepress";

export const docsDeveloperGuidelinesBase = "developerGuidelines";

const docsDeveloperGuidelines: DefaultTheme.SidebarItem[] = [
  {
    base: `/${docsDeveloperGuidelinesBase}/workflow/`,
    collapsed: true,
    items: [
      {
        link: "idea.md",
        text: "Idea",
      },
      {
        link: "plan.md",
        text: "Plan",
      },
      {
        link: "review.md",
        text: "Review",
      },
    ],
    link: "_.md",
    text: "Workflow",
  },
  {
    link: "/codeStyle.md",
    text: "Code style",
  },
  {
    base: `/${docsDeveloperGuidelinesBase}/frontend/`,
    collapsed: true,
    items: [
      {
        link: "state.md",
        text: "State",
      },
      {
        link: "requests.md",
        text: "Requests and loading",
      },
      {
        link: "components.md",
        text: "Components",
      },
      {
        link: "accessibility.md",
        text: "Accessibility",
      },
      {
        link: "localization.md",
        text: "Localization",
      },
      {
        link: "actionLogger.md",
        text: "User action logger",
      },
    ],
    link: "_.md",
    text: "Frontend",
  },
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
        link: "architecture.md",
        text: "Architecture",
      },
      {
        link: "validation.md",
        text: "Validation",
      },
      {
        link: "openAPI.md",
        text: "OpenAPI",
      },
      {
        link: "rules.md",
        text: "Rules",
      },
      {
        link: "dev.md",
        text: "/api/dev",
      },
    ],
    link: "_.md",
    text: "API",
  },
  {
    link: "/resourceLifecycle.md",
    text: "Resource lifecycle",
  },
  {
    link: "/entitiesSchemas.md",
    text: "Entities schemas",
  },
  {
    link: "/databaseMigrations.md",
    text: "Database migrations",
  },
  {
    link: "/howToAddSpaceType.md",
    text: "How to add a space type",
  },
];
export default docsDeveloperGuidelines;
