# Frontend localization

Localization is divided between application-wide messages and feature-owned messages. The location of a string reflects who owns its meaning and lifecycle.

[[toc]]

## Global messages

Messages shared across unrelated features live in `i18n/locales/`. The `i18n.locales` configuration in `nuxt.config.ts` is the source of supported locale codes, and every global locale file must cover the complete list.

Use global messages for generic actions and application concepts such as save, delete, cancel, authentication, and shared errors.

## Component and workspace-type messages

UI owned by a specific workspace type lives in an adjacent `<component>.locales.json` file. The component connects it with:

```vue
<i18n lang="json" src="./Component.locales.json"></i18n>
```

It reads those messages through `useI18n({ useScope: "local" })`. Every local file declares messages for all configured locales. Do not move type-owned labels into the global locale files merely because several components of that type use related wording.

## Type names

Workspace type display names are consumed by generic selection UI rather than one type component. They therefore live in `app/constants/workspaces/typeNames/<type>.ts` and are collected in a complete registry. Adding a supported locale requires translating every registered type name.

Unknown runtime locale strings fall back to the English type name, while configured locales should always have an explicit value.
