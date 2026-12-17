<template>
  <div class="palette_gallery">
    <header class="gallery_heading">
      <h1>Control palettes and states</h1>
      <p>
        Choose a palette to inspect fixed states. Inputs and buttons have six
        states; textarea, checkboxes and closed selects five; link buttons and
        expanded selects four. Disabled selects stay closed. Fields use the
        shared surface background. Open the dropdown examples to compare
        explicit and omitted palettes. Alerts and toasts below keep their
        semantic colors independently of the palette picker.
      </p>
    </header>

    <UiContainer class="palette_container">
      <div class="gallery_toolbar">
        <h2>{{ palette }}</h2>
        <UiSelect
          class="palette_picker"
          label="Palette"
          listbox-align="right"
          v-model="selectedPalette"
          :options="PALETTE_OPTIONS"
          :palette="palette"
          :size="'--s-16'"
          :use-thematic-palette="false"
        />
      </div>

      <section
        class="variant_group"
        v-for="variant in VARIANTS"
        :key="variant"
        :aria-labelledby="`${palette}-${variant}`"
      >
        <h3 :id="`${palette}-${variant}`">
          {{
            {
              plain: "Input",
              button: "Input with a button",
              textarea: "Textarea",
              checkbox_off: "Unchecked checkbox",
              checkbox_on: "Checked checkbox",
              select_closed: "Select: closed",
              select_open: "Select: expanded",
              standalone_button: "Button",
              link_button: "Link button",
            }[variant]
          }}
        </h3>

        <div class="state_grid">
          <figure
            class="state_preview"
            v-for="state in __statesForVariant(variant)"
            :key="state"
            :class="[
              state,
              variant,
            ]"
            :style="__previewStyle(palette, state)"
          >
            <figcaption>{{ state }}</figcaption>

            <div
              class="preview_control"
              inert
            >
              <UiInput
                model-value="Example"
                v-if="variant === 'plain' || variant === 'button'"
                v-bind="
                  variant === 'button'
                    ? {
                        button: {
                          type: 'button',
                          ariaLabel: 'Confirm',
                        },
                        icon: {
                          icon: 'check',
                        },
                      }
                    : {}
                "
                :disabled="state === 'disabled' || state === 'loading'"
                :is-loading="state === 'loading'"
                :label="`${palette}: Input${variant === 'button' ? ' with a button' : ''}, ${state}`"
                :palette="palette"
                :size="'--s-16'"
                :use-thematic-palette="false"
              />
              <UiTextArea
                model-value="Example"
                v-else-if="variant === 'textarea'"
                :disabled="state === 'disabled'"
                :label="`${palette}: Textarea, ${state}`"
                :palette="palette"
                :save-on-enter="false"
                :size="'--s-16'"
                :use-thematic-palette="false"
              />
              <UiCheckbox
                v-else-if="
                  variant === 'checkbox_off' || variant === 'checkbox_on'
                "
                :aria="{
                  label: `${palette}: ${variant === 'checkbox_on' ? 'Checked' : 'Unchecked'} checkbox, ${state}`,
                }"
                :disabled="state === 'disabled'"
                :fit-content="true"
                :label-visible="false"
                :model-value="variant === 'checkbox_on'"
                :palette="palette"
                :use-thematic-palette="false"
              />
              <UiSelect
                v-else-if="
                  variant === 'select_closed' || variant === 'select_open'
                "
                :disabled="state === 'disabled'"
                :label="`${palette}: Select: ${variant === 'select_open' ? 'expanded' : 'closed'}, ${state}`"
                :model-value="{
                  id: 'first',
                  name: 'First',
                }"
                :options="[
                  {
                    id: 'first',
                    name: 'First',
                  },
                  {
                    id: 'second',
                    name: 'Second',
                  },
                  {
                    id: 'third',
                    name: 'Third',
                  },
                ]"
                :palette="palette"
                :size="'--s-16'"
                :use-thematic-palette="false"
              />
              <UiButton
                v-else-if="variant === 'standalone_button'"
                :disabled="state === 'disabled'"
                :icon="{
                  icon: 'add',
                }"
                :is-active="state === 'active'"
                :is-loading="state === 'loading'"
                :palette="palette"
                :use-thematic-palette="false"
                ><span>Action</span></UiButton
              >
              <UiLinkButton
                v-else
                :icon="{
                  icon: 'add',
                }"
                :is-active="state === 'active'"
                :palette="palette"
                :to="`#${palette}`"
                :use-thematic-palette="false"
                ><span>Action</span></UiLinkButton
              >
              <UiIcon
                class="preview_collapse"
                icon="collapse"
                v-if="variant === 'select_open'"
                :palette="palette"
                :scale="0.8"
              />
            </div>
          </figure>
        </div>
      </section>

      <section
        aria-labelledby="segmented-switcher-previews"
        class="variant_group"
      >
        <h3 id="segmented-switcher-previews">Segmented switcher</h3>
        <div class="notification_grid">
          <figure class="state_preview">
            <figcaption>Text slots · selected palette</figcaption>
            <UiSwitcherSegmented
              title="Storage units preview"
              v-model="switcherUnit"
              :palette="palette"
              :use-thematic-palette="false"
              :values="SWITCHER_UNITS"
            >
              <template #gb>GB</template>
              <template #mb>MB</template>
            </UiSwitcherSegmented>
          </figure>
          <figure class="state_preview">
            <figcaption>Icon slots · selected palette</figcaption>
            <UiSwitcherSegmented
              title="Storage view preview"
              v-model="switcherView"
              :palette="palette"
              :use-thematic-palette="false"
              :values="SWITCHER_VIEWS"
            >
              <template #disk>
                <UiIcon icon="hard_drive" />
                <span class="a11y_visible">Disk</span>
              </template>
              <template #storage>
                <UiIcon icon="storage" />
                <span class="a11y_visible">Storage</span>
              </template>
            </UiSwitcherSegmented>
          </figure>
          <figure class="state_preview">
            <figcaption>Disabled · selected palette</figcaption>
            <UiSwitcherSegmented
              disabled
              model-value="gb"
              title="Disabled storage units preview"
              :palette="palette"
              :use-thematic-palette="false"
              :values="SWITCHER_UNITS"
            >
              <template #gb>GB</template>
              <template #mb>MB</template>
            </UiSwitcherSegmented>
          </figure>
          <figure class="state_preview">
            <figcaption>Application theme</figcaption>
            <UiSwitcherSegmented
              title="Thematic storage units preview"
              v-model="thematicSwitcherUnit"
              :values="SWITCHER_UNITS"
            >
              <template #gb>GB</template>
              <template #mb>MB</template>
            </UiSwitcherSegmented>
          </figure>
        </div>
      </section>

      <section
        aria-labelledby="live-previews"
        class="variant_group"
      >
        <h3 id="live-previews">Live foregrounds and interactions</h3>
        <div class="notification_grid">
          <UiButton
            no-background
            :icon="{
              icon: 'add',
            }"
            :palette="palette"
            :use-thematic-palette="false"
            >Surface action</UiButton
          >
          <UiLinkButton
            no-background
            to="#live-previews"
            :icon="{
              icon: 'add',
            }"
            :palette="palette"
            :use-thematic-palette="false"
            >Surface link</UiLinkButton
          >
          <UiButton
            :icon="{
              icon: 'add',
            }"
            :palette="palette"
            :use-thematic-palette="false"
            >Filled action</UiButton
          >
          <UiButton
            disabled
            no-background
            :icon="{
              icon: 'add',
            }"
            :palette="palette"
            :use-thematic-palette="false"
            >Disabled action</UiButton
          >
          <UiButton
            is-loading
            no-background
            :icon="{
              icon: 'add',
            }"
            :palette="palette"
            :use-thematic-palette="false"
            >Loading action</UiButton
          >
          <UiInput
            label="Live field"
            model-value="Example"
            :button="{
              ariaLabel: 'Field action',
              type: 'button',
            }"
            :icon="{
              icon: 'check',
            }"
            :palette="palette"
            :use-thematic-palette="false"
          />
          <UiSelect
            label="Surface select"
            :icon="{
              icon: 'check',
            }"
            :model-value="LIVE_OPTIONS[0] ?? null"
            :options="LIVE_OPTIONS"
            :palette="palette"
            :use-thematic-palette="false"
          />
          <UiSelect
            interactive-background
            label="Interactive select"
            no-background
            :icon="{
              icon: 'check',
            }"
            :model-value="LIVE_OPTIONS[0] ?? null"
            :options="LIVE_OPTIONS"
            :palette="palette"
            :use-thematic-palette="false"
          />
          <UiCheckbox
            label="Surface checkbox"
            :model-value="true"
            :palette="palette"
            :use-thematic-palette="false"
          />
          <UiCheckbox
            label="Transparent checkbox"
            no-background
            :model-value="true"
            :palette="palette"
            :use-thematic-palette="false"
          />
          <UiCheckbox
            full-hover
            label="Full hover checkbox"
            :model-value="true"
            :palette="palette"
            :use-thematic-palette="false"
          />
          <span
            aria-label="Standalone palette icon"
            role="img"
            ><UiIcon
              icon="check"
              :palette="palette"
            /></span
          >
          <UiIconText
            hover-enable
            :palette="palette"
          >
            <template #icon
              ><UiIcon
                icon="check"
                :palette="palette"
              /></template
            >
            <template #text>Palette caption</template>
          </UiIconText>
        </div>
      </section>

      <section
        aria-labelledby="dropdown-previews"
        class="variant_group"
      >
        <h3 id="dropdown-previews">UiDropdown</h3>
        <div class="notification_grid">
          <figure class="state_preview">
            <figcaption>With an explicit palette</figcaption>
            <UiDropdown
              :palette="palette"
              :use-thematic-palette="false"
            >
              <template #trigger="{ open, panelId, toggle }">
                <UiButton
                  aria-haspopup="true"
                  :aria-controls="panelId"
                  :aria-expanded="open"
                  :palette="palette"
                  :use-thematic-palette="false"
                  @click="toggle"
                  >Open palette dropdown</UiButton
                >
              </template>
              <p>Example dropdown content.</p>
            </UiDropdown>
          </figure>
          <figure class="state_preview">
            <figcaption>Without a dropdown palette</figcaption>
            <UiDropdown :use-thematic-palette="false">
              <template #trigger="{ open, panelId, toggle }">
                <UiButton
                  aria-haspopup="true"
                  :aria-controls="panelId"
                  :aria-expanded="open"
                  :palette="palette"
                  :use-thematic-palette="false"
                  @click="toggle"
                  >Open neutral dropdown</UiButton
                >
              </template>
              <p>Example dropdown content.</p>
            </UiDropdown>
          </figure>
        </div>
      </section>

      <section
        aria-labelledby="alert-previews"
        class="variant_group"
      >
        <h3 id="alert-previews">UiAlert</h3>

        <div
          class="variant_group"
          v-for="variant in ALERT_VARIANTS"
          :key="variant"
        >
          <h4>
            {{
              {
                block: "Block",
                internal_link: "Internal link",
                external_link: "External link",
              }[variant]
            }}
          </h4>

          <div class="notification_grid">
            <figure
              class="state_preview"
              v-for="notificationType in NOTIFICATION_TYPES"
              :key="notificationType"
            >
              <figcaption>{{ notificationType }}</figcaption>
              <div
                class="preview_control"
                inert
              >
                <UiAlert
                  v-bind="
                    variant === 'internal_link'
                      ? {
                          to: '#alert-previews',
                        }
                      : variant === 'external_link'
                        ? {
                            href: EXTERNAL_ALERT_URL,
                          }
                        : {}
                  "
                  :type="notificationType"
                  >Example alert message.</UiAlert
                >
              </div>
            </figure>
          </div>
        </div>
      </section>

      <section
        aria-labelledby="toast-previews"
        class="variant_group"
      >
        <h3 id="toast-previews">UiToast</h3>

        <div
          class="variant_group"
          v-for="variant in TOAST_VARIANTS"
          :key="variant"
        >
          <h4>
            {{
              {
                with_title: "With a title",
                without_title: "Without a title",
              }[variant]
            }}
          </h4>

          <div class="notification_grid">
            <figure
              class="state_preview"
              v-for="notificationType in NOTIFICATION_TYPES"
              :key="notificationType"
            >
              <figcaption>{{ notificationType }}</figcaption>
              <div
                class="preview_control"
                inert
              >
                <UiToast
                  description="Example notification message."
                  :duration="0"
                  :title="
                    variant === 'with_title'
                      ? {
                          success: 'Success notification',
                          info: 'Information notification',
                          warning: 'Warning notification',
                          error: 'Error notification',
                        }[notificationType]
                      : null
                  "
                  :type="notificationType"
                />
              </div>
            </figure>
          </div>
        </div>
      </section>
    </UiContainer>
  </div>
</template>

<script
  lang="ts"
  setup
>
/**
 * Preview and manually test color palettes on shared UI elements.
 *
 * @description
 * Shows fixed interaction states together for visual comparison. The local
 * palette picker updates palette-based controls and itself; its choice lasts
 * only for the lifetime of this page component. Preview controls opt out of
 * the application theme so it cannot override the locally selected palette.
 * Interactive dropdowns compare explicit and omitted palettes. Alert and toast
 * examples keep their semantic colors for side-by-side inspection.
 * Segmented switchers show text and icon slots, disabled behavior and a
 * separate application-theme example with page-local selection models.
 */
import { type CSSProperties, computed, shallowRef } from "vue";
import { definePageMeta } from "#imports";

import type { UiSelectOption } from "~/components/ui/Select/types";
import type { AutoGeneratedPalettes } from "~/types/color/autoGeneratedPalettes";

import palettes from "~/constants/color/autoGeneratedPalettesList";

import UiAlert from "~/components/ui/Alert/UiAlert.vue";
import UiButton from "~/components/ui/Button/UiButton.vue";
import UiLinkButton from "~/components/ui/Button/UiLinkButton.vue";
import UiCheckbox from "~/components/ui/Checkbox/UiCheckbox.vue";
import UiContainer from "~/components/ui/Container/UiContainer.vue";
import UiDropdown from "~/components/ui/Dropdown/UiDropdown.vue";
import UiIcon from "~/components/ui/Icon/UiIcon.vue";
import UiIconText from "~/components/ui/Icon/UiIconText.vue";
import UiInput from "~/components/ui/Input/UiInput.vue";
import UiSelect from "~/components/ui/Select/UiSelect.vue";
import UiSwitcherSegmented from "~/components/ui/Switcher/Segmented/UiSwitcherSegmented.vue";
import UiTextArea from "~/components/ui/TextArea/UiTextArea.vue";
import UiToast from "~/components/ui/Toast/UiToast.vue";

definePageMeta({
  i18n: false,
});

const DEFAULT_PALETTE = palettes[0];
const PALETTE_OPTIONS = palettes.map((paletteName) => ({
  id: paletteName,
  name: paletteName,
}));
const selectedPalette = shallowRef<UiSelectOption | null>({
  id: DEFAULT_PALETTE,
  name: DEFAULT_PALETTE,
});
const palette = computed(
  () =>
    palettes.find((paletteName) => paletteName === selectedPalette.value?.id) ??
    DEFAULT_PALETTE,
);

const SWITCHER_UNITS = [
  "gb",
  "mb",
] as const;
const SWITCHER_VIEWS = [
  "disk",
  "storage",
] as const;
const switcherUnit = shallowRef<(typeof SWITCHER_UNITS)[number]>("gb");
const switcherView = shallowRef<(typeof SWITCHER_VIEWS)[number]>("disk");
const thematicSwitcherUnit = shallowRef<(typeof SWITCHER_UNITS)[number]>("gb");

const LIVE_OPTIONS: UiSelectOption[] = [
  {
    id: "first",
    name: "First option",
    icon: "check",
  },
  {
    id: "second",
    name: "Second option",
    icon: "add",
  },
];

const STATES = [
  "default",
  "hover",
  "active",
  "focus",
  "disabled",
  "loading",
] as const;
const VARIANTS = [
  "plain",
  "button",
  "textarea",
  "checkbox_off",
  "checkbox_on",
  "select_closed",
  "select_open",
  "standalone_button",
  "link_button",
] as const;
const FIELD_STATES = STATES.filter((state) => state !== "loading");
const LINK_STATES = FIELD_STATES.filter((state) => state !== "disabled");
const EXTERNAL_ALERT_URL = "https://example.com/";
const NOTIFICATION_TYPES = [
  "success",
  "info",
  "warning",
  "error",
] as const;
const ALERT_VARIANTS = [
  "block",
  "internal_link",
  "external_link",
] as const;
const TOAST_VARIANTS = [
  "with_title",
  "without_title",
] as const;

/**
 * Select only states supported by the displayed component.
 *
 * @param variant - Gallery control variant
 * @return Supported preview states
 */
function __statesForVariant(variant: (typeof VARIANTS)[number]) {
  if (variant === "link_button" || variant === "select_open") {
    return LINK_STATES;
  }
  return variant === "plain" ||
    variant === "button" ||
    variant === "standalone_button"
    ? STATES
    : FIELD_STATES;
}

/**
 * Supply palette tokens for fixed visual previews.
 *
 * @description
 * Input and textarea snapshots use the approved shared component accents.
 * Checkboxes retain their current visuals and have no loading state.
 *
 * @param paletteName - Existing palette to preview
 * @param state - State shown without requiring user interaction
 * @return Page-local custom properties for the preview
 */
function __previewStyle(
  paletteName: AutoGeneratedPalettes,
  state: (typeof STATES)[number],
): CSSProperties {
  const tokenState = state === "loading" ? "disabled" : state;

  const checkboxState = tokenState === "active" ? "hover" : tokenState;

  return {
    "--preview-bg": `var(--plt-${paletteName}-bg-${tokenState})`,
    "--preview-text": `var(--plt-${paletteName}-text-${tokenState})`,
    "--preview-surface-text": `var(--plt-${paletteName}-surface-text-${tokenState})`,
    "--preview-button-border": `var(--plt-${paletteName}-${tokenState === "focus" || tokenState === "disabled" ? "border" : "bg"}-${tokenState})`,
    "--preview-checkbox-bg": `var(--plt-${paletteName}-bg-${checkboxState})`,
    "--preview-checkbox-default-bg": `var(--plt-${paletteName}-bg-default)`,
    "--preview-checkbox-border": `var(--plt-${paletteName}-border-${checkboxState})`,
    "--preview-checkbox-focus": `var(--plt-${paletteName}-border-focus)`,
  };
}
</script>

<style scoped>
.palette_gallery {
  display: flex;
  flex-direction: column;
  gap: var(--s-8);

  width: 100%;
  max-width: 100rem;
  margin-inline: auto;

  .gallery_heading {
    display: flex;
    flex-direction: column;
    gap: var(--s-5);
  }

  .palette_container {
    gap: var(--s-8);
    min-width: 0;
  }

  .gallery_toolbar {
    display: flex;
    gap: var(--s-6);
    align-items: center;
    justify-content: space-between;

    .palette_picker {
      width: var(--s-18);
      max-width: 60%;
      min-width: 0;
    }
  }

  .variant_group {
    display: flex;
    flex-direction: column;
    gap: var(--s-5);
    min-width: 0;
  }

  .state_grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: var(--s-6);

    @media (width >= 48rem) {
      grid-template-columns: repeat(3, minmax(0, 1fr));
    }

    @media (width >= 80rem) {
      grid-template-columns: repeat(6, minmax(0, 1fr));
    }
  }

  .notification_grid {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: var(--s-6);

    @media (width >= 48rem) {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }

    @media (width >= 80rem) {
      grid-template-columns: repeat(4, minmax(0, 1fr));
    }
  }

  .state_preview {
    display: flex;
    flex-direction: column;
    gap: var(--s-3);
    min-width: 0;

    figcaption {
      font-size: var(--s-7);
    }

    .preview_control {
      min-width: 0;
      pointer-events: none;
    }
  }
}

/* Only freeze states that cannot coexist through native interaction. */
.palette_gallery .state_preview {
  &.select_open {
    .preview_control {
      position: relative;
      padding-bottom: calc(var(--s-16) * 3 + var(--s-2) + var(--s-1) * 2);
    }

    .preview_collapse {
      position: absolute;
      top: var(--s-0);
      right: var(--s-1);
      align-items: center;
      justify-content: center;
      width: var(--s-16);
      height: var(--s-16);
    }

    :deep(.preview_collapse svg) {
      fill: var(--preview-surface-text) !important;
    }

    /* Freeze the existing menu inside an inert visual preview. */
    :deep(.ui_select .listbox_wrp) {
      display: block !important;
    }

    :deep(.ui_select .select_wrp > .ui_icon svg) {
      visibility: hidden;
    }
  }

  &.hover,
  &.active,
  &.focus {
    :deep(.select_wrp) {
      --ui-select-accent: var(--preview-bg);
      --ui-select-surface-color: var(--preview-surface-text);
      --ui-select-fill-color: var(--preview-text);
      --ui-select-icon-color: var(--preview-surface-text);
      --ui-select-leading-icon-color: var(--preview-surface-text);
    }

    :deep(.input_wrp) {
      --ui-input-accent: var(--preview-bg);
      --ui-input-icon-color: var(--preview-text);
    }

    :deep(.textarea_wrp) {
      --ui-textarea-accent: var(--preview-bg);
    }

    :deep(.ui_button_base) {
      --ui-button-icon-color: var(--preview-text);

      color: var(--preview-text);
      background: var(--preview-bg);
      border-color: var(--preview-button-border);
    }
  }

  &.focus {
    :deep(.input_wrp),
    :deep(.textarea_wrp),
    :deep(.ui_select .select_wrp) {
      outline: var(--outline-1) solid var(--preview-bg);
      outline-offset: calc(-1 * var(--outline-1));
    }

    :deep(.ui_button_base) {
      outline: var(--outline-1) solid var(--preview-button-border);
      outline-offset: calc(-1 * var(--outline-1));
    }

    :deep(.ui_checkbox) {
      outline: var(--outline-1) solid var(--preview-checkbox-focus);
      outline-offset: var(--s-3);
    }

    :deep(.ui_checkbox .box) {
      background: var(--preview-checkbox-default-bg);
    }
  }

  &.hover,
  &.active {
    :deep(.ui_checkbox .box) {
      background: var(--preview-checkbox-bg);
      border-color: var(--preview-checkbox-border);
    }
  }
}
</style>
