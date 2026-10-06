import { UUID_V4_REGEX } from "~~/shared/constants/regexes.js";

/**
 * Remove UUID entity identifiers from a route path before diagnostic storage.
 *
 * @param route - Route path without origin, query or hash
 * @return Route with UUID path segments replaced by a stable placeholder
 */
export default function (route: string): string {
  return route
    .split("/")
    .map((segment) => (UUID_V4_REGEX.test(segment) ? ":entity" : segment))
    .join("/");
}
