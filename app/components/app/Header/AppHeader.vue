<template>
  <header
    :style="{
      zIndex: zIndex.header
    }"
  >
    <UiContainer
      :responsive="true"
      :attachedTo="'top'"
      :fullWidth="true"
    >
      <div class="wrp_main">
        <UiLink :preset="'home'">
          <span class="text_link main_link"> better </span>
        </UiLink>

        <AppSearch />

        <div class="wrp_controls">
          <UiLink :preset="'auth'">
            <UiIconText :hoverEnable="true">
              <template #icon>
                <UiIcon :icon="'login'" />
              </template>
              <template #text>Login</template>
            </UiIconText>
          </UiLink>
        </div>
      </div>
    </UiContainer>
  </header>
</template>

<script lang="ts" setup>
import zIndex from "~/constants/zIndex";

import AppSearch from "~/components/app/Search/AppSearch.vue";
import UiLink from "~/components/shared/Link/UiLink.vue";
</script>

<style scoped>
header {
  position: sticky;
  top: 0;
  left: 0;

  display: flex;
  flex-direction: column;
  align-items: center;

  width: 100dvw;

  @media (width >= 80rem) {
    width: 100%;
  }
}

.wrp_main {
  display: flex;
  flex-direction: row;
  align-items: center;
  gap: var(--s-9);

  width: 100%;
}

.wrp_controls {
  width: 100%;

  display: flex;
  flex-direction: row;
  justify-content: flex-end;
}

.main_link {
  font-size: var(--s-10);
  font-weight: 700;
  text-decoration: underline;
}
</style>
