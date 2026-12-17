import { unref } from "vue";
import {
  defineNuxtRouteMiddleware,
  navigateTo,
  useBrowserLocale,
  useCookieLocale,
  useLocalePath,
  useNuxtApp,
  useRequestHeaders,
  useRuntimeConfig,
} from "#imports";

import PATHS from "~/constants/app/paths.js";

/**
 * Resolve the unprefixed administrative entry to a supported locale route.
 *
 * @description
 * Only /admin and its trailing-slash form are redirected. The selected locale
 * cookie wins, followed by the supported browser locale and application locale.
 * The localized parent middleware then checks authentication and permissions.
 */
export default defineNuxtRouteMiddleware((to) => {
  if (to.path !== PATHS.ADMIN && to.path !== `${PATHS.ADMIN}/`) {
    return;
  }
  const localePath = useLocalePath();
  const { $i18n } = useNuxtApp();
  let cookieLocale = useCookieLocale().value;
  if (import.meta.server) {
    // i18n initialization may have updated its reactive cookie already.
    const detection = useRuntimeConfig().public.i18n.detectBrowserLanguage;
    if (typeof detection === "object" && detection.useCookie) {
      const prefix = `${detection.cookieKey}=`;
      cookieLocale =
        useRequestHeaders([
          "cookie",
        ])
          .cookie?.split(";")
          .map((part) => part.trim())
          .find((part) => part.startsWith(prefix))
          ?.slice(prefix.length) ?? "";
    }
  }
  const browserLocale = useBrowserLocale();
  const supportedLocales = unref($i18n.locales).map((entry) =>
    typeof entry === "string" ? entry : entry.code,
  );
  const selectedLocale =
    supportedLocales.find((code) => code === cookieLocale) ??
    supportedLocales.find((code) => code === browserLocale) ??
    unref($i18n.locale);
  return navigateTo(
    {
      path: localePath(PATHS.ADMIN, selectedLocale),
      query: to.query,
      hash: to.hash,
    },
    {
      replace: true,
    },
  );
});
