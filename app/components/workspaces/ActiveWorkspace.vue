<template>
  <div
    role="tabpanel"
    :aria-labelledby="workspaceTabId(activeWorkspace?.id ?? '')"
    :id="WORKSPACE_PANEL_ID"
  >
    {{ activeWorkspace?.id }}
  </div>
</template>

<script
  lang="ts"
  setup
>
import {
  WORKSPACE_PANEL_ID,
  workspaceTabId,
} from "~/constants/workspaces/domIds.js";

import useActiveWorkspace from "~/composables/useActiveWorkspace.ts";

const activeWorkspace = useActiveWorkspace();
</script>

<style scoped></style>
