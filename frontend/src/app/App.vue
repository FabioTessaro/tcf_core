<script setup lang="ts">
// The portal's root: the routed page, and the app's one host for each kind
// of layer opened from code: dialogs (useDialog), tooltips (v-tooltip) and
// toasts (useToast); the hotkeys help, opened with "?"; and the global
// context menu, off until an app turns it on (enablePageMenu).
import { ToastRegion } from "@shared/components/feedback";
import { PageMenuHost } from "@shared/components/navigation";
import { DialogHost, HotkeysHelp, TooltipHost } from "@shared/components/overlays";
</script>

<template>
  <RouterView />
  <DialogHost />
  <HotkeysHelp />
  <TooltipHost />
  <ToastRegion />
  <PageMenuHost />
</template>
