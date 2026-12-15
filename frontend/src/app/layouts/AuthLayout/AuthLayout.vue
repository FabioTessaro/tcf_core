<script setup lang="ts">
// The sign-in pages' layout (12.01), like the library's cover: the brand
// column (logo, kicker, the portal's motto, the build), then the form in a
// card on the low-poly pattern past the 10° line. On phones the brand is a
// header and the card sits on a page split in two: flat above, the pattern
// below, past the same line turned across; the build goes under the card.
// Follows the theme. Moving between the pages, the card's content slides:
// forward from the right, back to sign in from the left (instant with
// reduced motion: the durations are 0). The language menu sits in the top
// right corner (language.ts).
import { LanguageMenu } from "@shared/components/navigation";
import { Logo } from "@shared/components/primitives";

import AuthBrand from "./AuthBrand.vue";
import AuthMeta from "./AuthMeta.vue";
import TrianglePattern from "./TrianglePattern.vue";
import { useGuestLanguage } from "./language";

const { options, current } = useGuestLanguage();
</script>

<template>
  <div class="auth-layout">
    <LanguageMenu v-model="current" class="auth-language" :languages="options" />
    <aside class="auth-brand-column">
      <Logo class="auth-logo" />
      <AuthBrand />
    </aside>
    <main class="auth-main">
      <div class="auth-art" aria-hidden="true">
        <div class="auth-art-fill"><TrianglePattern /></div>
      </div>
      <div class="auth-card">
        <RouterView v-slot="{ Component, route }">
          <Transition :name="route.name === 'login' ? 'auth-back' : 'auth-forward'" mode="out-in">
            <component :is="Component" :key="route.path" />
          </Transition>
        </RouterView>
      </div>
      <AuthMeta class="auth-meta-phone" />
    </main>
  </div>
</template>

<style scoped lang="scss" src="./AuthLayout.scss"></style>
