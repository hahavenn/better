import type { RouteLocationRaw } from "vue-router";
import { navigateTo, useRouter } from "#imports";

const BACK_URL_QUERY_KEY = "backUrl";
// Synthetic base used only to parse and validate relative URLs consistently on client and server.
const URL_PARSING_ORIGIN = "http://internal.invalid";

type ResolveBackUrlOptions = {
  exclude?: readonly RouteLocationRaw[];
};

/**
 * Normalize an untrusted internal return URL.
 *
 * @param value - Candidate route-query value
 * @return Normalized internal path with query and hash, or `null`
 */
function __normalizeBackUrl(value: unknown): string | null {
  if (
    typeof value !== "string" ||
    !value.startsWith("/") ||
    value.startsWith("//")
  ) {
    return null;
  }

  try {
    const url = new URL(value, URL_PARSING_ORIGIN);
    if (url.origin !== URL_PARSING_ORIGIN) {
      return null;
    }

    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return null;
  }
}

/**
 * Reusable internal return-route behavior.
 *
 * @description Creates intermediate destinations carrying a safe `backUrl`,
 * resolves the current return target against a trusted fallback and optional
 * exclusions, and can navigate back with history replacement. State remains
 * scoped to this invocation and the current route.
 *
 * @return Helpers for creating, resolving, and following return URLs
 */
export default function (defaultBackUrl?: string) {
  const router = useRouter();

  /**
   * Add a return URL to an internal intermediate destination.
   *
   * @param destination - Intermediate application route
   * @param backUrl - Route to restore, defaulting to the current full route
   * @return Resolved destination with its existing query/hash and safe back URL
   */
  function withBackUrl(
    destination: RouteLocationRaw,
    backUrl: string = defaultBackUrl ?? router.currentRoute.value.fullPath,
  ): RouteLocationRaw {
    const resolvedDestination = router.resolve(destination);
    const normalizedBackUrl = __normalizeBackUrl(backUrl);
    const query = {
      ...resolvedDestination.query,
    };

    if (
      normalizedBackUrl &&
      new URL(normalizedBackUrl, URL_PARSING_ORIGIN).pathname !==
        resolvedDestination.path
    ) {
      query[BACK_URL_QUERY_KEY] = normalizedBackUrl;
    } else {
      Reflect.deleteProperty(query, BACK_URL_QUERY_KEY);
    }

    return {
      hash: resolvedDestination.hash,
      path: resolvedDestination.path,
      query,
    };
  }

  /**
   * Resolve the current untrusted `backUrl` against application policy.
   *
   * @param fallback - Trusted internal route used when no safe target exists
   * @param options - Internal routes that cannot be restored
   * @return Safe normalized return route or the resolved fallback
   */
  function resolveBackUrl(
    fallback: RouteLocationRaw,
    options: ResolveBackUrlOptions = {},
  ): string {
    const resolvedFallback = router.resolve(fallback).fullPath;
    const normalizedBackUrl = __normalizeBackUrl(
      router.currentRoute.value.query[BACK_URL_QUERY_KEY],
    );

    if (!normalizedBackUrl) {
      return resolvedFallback;
    }

    const backPath = new URL(normalizedBackUrl, URL_PARSING_ORIGIN).pathname;
    const isExcluded = options.exclude?.some(
      (excludedRoute) => router.resolve(excludedRoute).path === backPath,
    );

    return isExcluded ? resolvedFallback : normalizedBackUrl;
  }

  /**
   * Replace an intermediate route with its safe return target.
   *
   * @param fallback - Trusted internal route used when no safe target exists
   * @param options - Internal routes that cannot be restored
   * @return Promise resolved after Nuxt navigation finishes
   */
  async function redirectBack(
    fallback: RouteLocationRaw,
    options: ResolveBackUrlOptions = {},
  ): Promise<void> {
    await navigateTo(resolveBackUrl(fallback, options), {
      replace: true,
    });
  }

  return {
    redirectBack,
    resolveBackUrl,
    withBackUrl,
  };
}
