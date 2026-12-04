<script setup lang="ts">
// The portal's root: the routed page, and the app's one host for each kind
// of layer opened from code: dialogs (useDialog), tooltips (v-tooltip) and
// toasts (useToast).
import { ToastRegion } from "@shared/components/feedback";
import { DialogHost, TooltipHost } from "@shared/components/overlays";
</script>

<template>
  <RouterView />
  <DialogHost />
  <TooltipHost />
  <ToastRegion />
</template>
