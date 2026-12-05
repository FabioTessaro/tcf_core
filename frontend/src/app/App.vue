<script setup lang="ts">
// The portal's root: the routed page, and the app's one host for each kind
// of layer opened from code: dialogs (useDialog), tooltips (v-tooltip) and
// toasts (useToast); and the hotkeys help, opened with "?".
import { ToastRegion } from "@shared/components/feedback";
import { DialogHost, HotkeysHelp, TooltipHost } from "@shared/components/overlays";
</script>

<template>
  <RouterView />
  <DialogHost />
  <HotkeysHelp />
  <TooltipHost />
  <ToastRegion />
</template>
