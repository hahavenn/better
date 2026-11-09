<template>
  <a
    class="app_nav_link"
    target="_self"
    :class="{
      screen_menu: screenMenu,
    }"
    :href="href"
  >
    {{ text }}
  </a>
</template>

<script
  lang="ts"
  setup
>
defineProps<{
  href: string;
  screenMenu?: boolean;
  text: string;
}>();
</script>

<style scoped>
.app_nav_link {
  display: flex;
  align-items: center;
  padding: 0 12px;
  color: var(--vp-c-text-1);
  font-weight: 500;
  font-size: 14px;
  line-height: var(--vp-nav-height);
  transition: color 0.25s;

  &:hover {
    color: var(--vp-c-brand-1);
  }

  &.screen_menu {
    display: block;
    border-bottom: 1px solid var(--vp-c-divider);
    padding: 12px 0 11px;
    line-height: 24px;
    transition:
      border-color 0.25s,
      color 0.25s;
  }
}
</style>
