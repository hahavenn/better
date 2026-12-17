# Segmented switcher

`UiSwitcherSegmented` chooses one string key in a compact joined control. It is a separate variant from `Switcher/Slash/UiSwitcherSlash.vue`.

## Usage

```vue
<UiSwitcherSegmented
  v-model="unit"
  title="Size units"
  :values="units"
>
  <template #gb>GB</template>
  <template #mb>MB</template>
</UiSwitcherSegmented>
```

Use `units = ["gb", "mb"] as const` and a local model initialized to one of those keys. The owner keeps the model valid if the values change. No component state is persisted.

## Contract

| Input                | Meaning                                                                                                             |
| -------------------- | ------------------------------------------------------------------------------------------------------------------- |
| `v-model` (required) | Selected string key; follows external updates.                                                                      |
| `values` (required)  | Nonempty readonly array of unique ordered keys defining option order and slot names.                                |
| `title` (required)   | Localized accessible group name in a hidden legend.                                                                 |
| `disabled`           | Disables the native radio group; default `false`.                                                                   |
| `palette`            | Fallback palette; defaults to the generated project palette.                                                        |
| `useThematicPalette` | Prefers the injected application palette; default `true`. Without a provider, the explicit/default palette applies. |

Each key defines a named slot, such as `#gb`, receiving `{ selected, disabled, palette }`. Supply text or icons with visually hidden accessible text. Do not nest interactive elements in option labels. Without a slot, the key is fallback text. Ordinary text and icons inherit the current control foreground.

An accepted user selection emits `update:modelValue`, then `change(value)`. Repeated or disabled choices emit nothing. Feature owners use `change` for semantic action logging. There are no exposed methods or loading state; pass `disabled` during asynchronous work if needed.

Native fieldset, legend, associated labels and radio inputs provide semantics. Each instance has unique group names/IDs within an application. Tab reaches the selected radio, arrows move selection and Space selects using browser behavior. The option label displays the focus-visible outline. Selected, hover, active, focus and disabled colors follow the resolved palette in both color schemes; no custom timers or animation lifecycle are introduced.

The control fits its content; owners decide placement and wrapping alongside other controls. Set `:use-thematic-palette="false"` for a fixed palette. Text, icon, disabled and thematic examples are on `/__test/palettes_ui_element`.
