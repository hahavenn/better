# Frontend localization

Localization is divided between global messages and component-owned messages. The location of a string reflects who owns its meaning and lifecycle rather than only how many literal usages currently exist.

[[toc]]

## Global messages

Messages shared by multiple independent components or consumed outside a Vue SFC live in `i18n/locales/`. The `i18n.locales` configuration in `nuxt.config.ts` is the source of supported locale codes, and one global messages file must exist for every configured locale with the same message structure.

Use global messages for generic actions and application concepts such as save, delete, cancel, authentication, shared validation and errors, plugin/composable/utility messages, and catalogs owned jointly by several components. A key does not become component-owned merely because it currently has one literal consumer when its meaning is part of a stable shared contract.

## Component-owned messages

A message whose meaning and lifecycle belong to one Vue SFC lives beside that component in `<Component>.locales.json`. This applies equally to pages, feature components, shared application components, UI primitives with internal default text, the global error component, and space-type components.

Each local file contains every configured locale in one JSON object and gives every locale the same key structure. Do not create separate per-locale files beside a component. Connect the catalog to its sibling SFC and select the local composer:

```vue
<i18n
  lang="json"
  src="./SomeComponent.locales.json"
></i18n>

<script
  lang="ts"
  setup
>
import { useI18n } from "#imports";

const { t } = useI18n({
  useScope: "local",
});
</script>
```

Local keys describe the component's own message set without repeating an unnecessary global namespace. The local composer falls back to global messages, so shared actions and other application-wide text stay global instead of being copied into each component catalog.

When a local message gains a second independent owner, promote it to the global catalogs and update every consumer in the same task. Conversely, when a closed UI flow has one clear SFC owner, keep its messages with that owner rather than reserving a global namespace for hypothetical reuse.

## Manual testing pages

Retained manual testing and visual inspection pages under `app/pages/__test/` may keep English preview labels directly in their templates without a locale catalog. They use `i18n: false` for unprefixed `/__test/<subject>` routes. See the manual testing page convention in [`app/AGENTS.md`](https://github.com/hahavenn/better/blob/main/app/AGENTS.md).

## Completeness checks

[`tests/unit/i18n/locales.test.ts`](https://github.com/hahavenn/better/blob/main/tests/unit/i18n/locales.test.ts) verifies the configured global files, identical key structures, every component-local locale set, and the connection between a local catalog and its sibling SFC. The check guarantees structural completeness, not translation quality or whether every key is used; review meaning, tone, interpolation and accessible labels when messages change.

Space-type localization follows the same component rule, with type registration details documented in [How to add a new space type](../howToAddSpaceType.md#10-add-localization).

## Type names

Space type display names are consumed by generic selection UI rather than one type component. Their registration and translation requirements are documented in [How to add a new space type](../howToAddSpaceType.md#3-register-the-type-identity). Unknown runtime locale strings fall back to the English type name, while configured locales should always have an explicit value.
