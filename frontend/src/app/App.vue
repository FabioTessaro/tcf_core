<script setup lang="ts">
// The portal's root: the routed page, and the app's one host for each kind
// of layer opened from code: dialogs (useDialog), tooltips (v-tooltip) and
// toasts (useToast); the hotkeys help, opened with "?"; the global context
// menu, off until an app turns it on (enablePageMenu); and the connection
// banner while the server cannot be reached (FE-CACHE-005).
import { onBeforeUnmount, ref } from "vue";

import { ConnectionBanner, ToastRegion } from "@shared/components/feedback";
import { PageMenuHost } from "@shared/components/overlays";
import { DialogHost, HotkeysHelp, TooltipHost } from "@shared/components/overlays";
import { checkConnection, isOnline, onConnectionChange } from "@shared/frappe";

const offline = ref(!isOnline());
const stop = onConnectionChange((online) => (offline.value = !online));
onBeforeUnmount(stop);
</script>

<template>
  <RouterView />
  <DialogHost />
  <HotkeysHelp />
  <TooltipHost />
  <ToastRegion />
  <PageMenuHost />
  <ConnectionBanner :offline="offline" @retry="checkConnection" />
</template>
