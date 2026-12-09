<template>
  <AppShell :title="t('better._')">
    <Transition v-bind="PAGE_TRANSITION">
      <div
        class="page_frame"
        :key="router.currentRoute.value.path"
      >
        <NuxtPage :transition="false" />
      </div>
    </Transition>
  </AppShell>
</template>

<script
  lang="ts"
  setup
>
import type { TransitionProps } from "vue";
import { useI18n, useRouter } from "#imports";

import useContextModeEscape from "~/composables/useContextModeEscape.js";

import AppShell from "~/components/AppShell.vue";

useContextModeEscape();

const { finalizePendingLocaleChange, t } = useI18n();
const router = useRouter();

/**
 * Page transition: the outgoing page fades out before the incoming one fades in
 *
 * @description
 * Animate the keyed DOM frame rather than NuxtPage's Suspense branch. In the
 * current Vue/Nuxt combination, out-in hooks on that branch retain previously
 * unmounted page trees. The frame keeps the same visual sequence through public
 * Transition APIs without linking successive Suspense branches. Use the router's
 * current route because Nuxt's deferred useRoute updates after page rendering.
 * Query/hash-only navigation keeps the frame and its local page state alive.
 *
 * `out-in` is required for the fade — otherwise both pages animate at once and
 * the layout jumps. `onBeforeEnter` awaits the pending locale change: with
 * `i18n.skipSettingLocaleOnNavigate` the locale is applied only when the
 * transition starts, so the outgoing page is not shown already translated
 */
const PAGE_TRANSITION: TransitionProps = {
  mode: "out-in",
  name: "page",
  onBeforeEnter: async () => {
    await finalizePendingLocaleChange();
  },
};
</script>

<style scoped>
.page_frame {
  display: flex;
  flex-direction: column;
  flex-grow: 1;
  min-width: 0;
}
</style>
