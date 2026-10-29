import type { Theme } from "vitepress";
import DefaultTheme from "vitepress/theme";

import AppNavLink from "./AppNavLink.vue";

export default {
  enhanceApp({ app }) {
    app.component("AppNavLink", AppNavLink);
  },
  extends: DefaultTheme,
} satisfies Theme;
