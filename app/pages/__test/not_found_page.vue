<template>
  <div />
</template>

<script
  lang="ts"
  setup
>
/**
 * Open the application's not-found screen for manual inspection.
 *
 * @description
 * Raises a fatal 404 error so Nuxt renders the existing error page, including
 * its localized heading and home navigation, on direct and client navigation.
 */
import { createError } from "#imports";

throw createError({
  fatal: true,
  statusCode: 404,
  statusMessage: "Not found page preview",
});
</script>
