<template>
  <PasswordSpace
    v-if="active?.type === SPACE_TYPES.PASSWORDS"
    :key="active.id"
    :space-id="active.id"
  />
</template>

<script
  lang="ts"
  setup
>
import { SPACE_TYPES } from "~~/shared/constants/spaces/types.js";

import useActiveSpace from "~/composables/useActiveSpace.js";

import PasswordSpace from "./PasswordSpace.vue";

const active = useActiveSpace();
</script>
