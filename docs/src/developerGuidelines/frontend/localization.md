# Frontend localization

Localization is divided between application-wide messages and feature-owned messages. The location of a string reflects who owns its meaning and lifecycle.

[[toc]]

## Global messages

Messages shared across unrelated features live in `i18n/locales/`. The `i18n.locales` configuration in `nuxt.config.ts` is the source of supported locale codes, and every global locale file must cover the complete list.

Use global messages for generic actions and application concepts such as save, delete, cancel, authentication, and shared errors.

## Component and workspace-type messages

The placement, connection, and locale-completeness requirements for workspace-type-owned messages are centralized in [How to add a new workspace type](../howToAddWorkspaceType.md#10-add-localization).

## Type names

Workspace type display names are consumed by generic selection UI rather than one type component. Their registration and translation requirements are documented in [How to add a new workspace type](../howToAddWorkspaceType.md#3-register-the-type-identity). Unknown runtime locale strings fall back to the English type name, while configured locales should always have an explicit value.
