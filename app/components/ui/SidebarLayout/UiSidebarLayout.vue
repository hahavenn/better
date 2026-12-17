<template>
  <div class="ui_sidebar_layout">
    <div class="mobile_navigation">
      <div
        class="a11y_visible"
        v-if="slots.title"
      >
        <slot name="title"></slot>
      </div>

      <UiDropdown
        class="navigation_dropdown"
        v-if="isMounted"
        v-model:open="open"
        :is-loading="props.isNavigationLoading"
        :match-trigger-width="true"
      >
        <template #trigger="{ open: isOpen, panelId, toggle }">
          <slot
            name="navigation-trigger"
            :open="isOpen"
            :panel-id="panelId"
            :toggle="toggle"
          ></slot>
        </template>

        <slot
          name="navigation"
          placement="dropdown"
          :close="close"
        ></slot>
      </UiDropdown>
    </div>

    <UiContainer :is-loading="props.isLoading">
      <div class="sidebar_layout">
        <aside class="desktop_navigation">
          <div
            class="navigation_title"
            v-if="slots.title"
          >
            <slot name="title"></slot>
          </div>

          <UiCustomScroll palette="neutral">
            <div class="navigation_content">
              <slot
                name="navigation"
                placement="sidebar"
                :close="close"
              ></slot>
            </div>
          </UiCustomScroll>
        </aside>

        <UiDivider
          class="desktop_divider"
          orientation="vertical"
        />

        <div class="active_section">
          <div class="section_content">
            <slot></slot>
          </div>
        </div>
      </div>
    </UiContainer>
  </div>
</template>

<script
  lang="ts"
  setup
>
import { onMounted, shallowRef, type VNode } from "vue";

import type {
  UiSidebarLayoutNavigationSlotProps,
  UiSidebarLayoutProps,
} from "./types.js";

import UiContainer from "~/components/ui/Container/UiContainer.vue";
import UiCustomScroll from "~/components/ui/CustomScroll/UiCustomScroll.vue";
import UiDivider from "~/components/ui/Divider/UiDivider.vue";
import UiDropdown from "~/components/ui/Dropdown/UiDropdown.vue";

const props = defineProps<UiSidebarLayoutProps>();
const slots = defineSlots<{
  default: () => VNode[];
  title?: () => VNode[];
  navigation: (props: UiSidebarLayoutNavigationSlotProps) => VNode[];
  "navigation-trigger": (props: {
    open: boolean;
    panelId: string;
    toggle: () => void;
  }) => VNode[];
}>();

const isMounted = shallowRef(false);
const open = shallowRef(false);

onMounted(() => {
  isMounted.value = true;
});

/**
 * Close the mobile navigation after a consumer accepts an action.
 *
 * @return Nothing
 */
function close() {
  open.value = false;
}
</script>

<style scoped>
.ui_sidebar_layout {
  display: flex;
  flex-grow: 1;
  flex-direction: column;
  gap: var(--s-6);
  width: 100%;

  .mobile_navigation {
    position: sticky;
    top: calc(var(--header-size) + var(--s-6));
    z-index: var(--z-sticky);
    width: 100%;

    .navigation_dropdown {
      width: 100%;
    }
  }

  .sidebar_layout {
    display: flex;
    flex-grow: 1;
    width: 100%;

    .desktop_navigation,
    .desktop_divider {
      display: none;
    }

    .active_section {
      flex: 1;
      min-width: 0;

      .section_content {
        display: flex;
        flex-direction: column;
        gap: var(--s-11);
        width: 100%;
      }
    }
  }

  @media (width >= 80rem) {
    .mobile_navigation {
      display: none;
    }

    .sidebar_layout {
      gap: var(--s-12);

      .desktop_navigation {
        /* Leave room for the app header, page gaps and container padding/borders. */
        --max-navigation-height: calc(
          100dvh -
          var(--header-size) -
          var(--s-6) -
          var(--s-7) -
          var(--s-7) -
          var(--s-1) -
          var(--s-1) -
          var(--s-6)
        );

        position: sticky;
        top: calc(var(--header-size) + var(--s-6) + var(--s-7) + var(--s-1));

        display: flex;
        flex: 0 1 25%;
        flex-direction: column;
        gap: var(--s-8);
        align-self: flex-start;

        width: 25%;
        min-width: 0;
        max-width: 20rem;
        max-height: var(--max-navigation-height);

        .navigation_title {
          flex-shrink: 0;
          overflow-wrap: anywhere;
          hyphens: auto;
        }

        .navigation_content {
          min-height: 0;
          overflow-y: auto;
        }
      }

      .desktop_divider {
        display: block;
      }

      .active_section {
        padding-block: var(--s-8);

        .section_content {
          gap: var(--s-12);
          max-width: 48rem;
          margin-inline: auto;
        }
      }
    }
  }
}
</style>
