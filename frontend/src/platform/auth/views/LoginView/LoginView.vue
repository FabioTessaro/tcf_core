<script setup lang="ts">
// Sign in (12.01.1): email and password; errors above the fields, never a
// toast. On success the portal loads again at the remembered destination
// (FE-SHELL-003), or the launcher.
import { reactive } from "vue";
import { useI18n } from "vue-i18n";
import { useRoute, useRouter } from "vue-router";

import { Form, FormField, InputPassword, InputText } from "@shared/components/forms";
import { Stack } from "@shared/components/layout";
import { Button } from "@shared/components/primitives";
import { internalRedirect } from "@shared/utils";

import { useLogin } from "../../composables/useLogin";

const { t } = useI18n();
const route = useRoute();
const router = useRouter();
const data = reactive({ email: "", password: "" });
const { pending, message, errors, signIn } = useLogin();

function onSubmit(): void {
  const destination = internalRedirect(route.query.redirect) ?? "/";
  void signIn({ ...data }, router.resolve(destination).href);
}
</script>

<template>
  <section class="login-view" aria-labelledby="login-title">
    <header class="login-view-head">
      <h1 id="login-title" class="login-view-title">{{ t("tcf_core.auth.login.title") }}</h1>
      <p class="login-view-intro">{{ t("tcf_core.auth.login.intro") }}</p>
    </header>
    <Form :errors="errors" :message="message" fluid @submit="onSubmit">
      <Stack gap="5">
        <FormField :label="t('tcf_core.auth.fields.email')" name="email" required>
          <InputText v-model="data.email" type="email" autocomplete="username" />
        </FormField>
        <Stack gap="2">
          <FormField :label="t('tcf_core.auth.fields.password')" name="password" required>
            <InputPassword v-model="data.password" autocomplete="current-password" />
          </FormField>
          <Button
            class="login-view-forgot"
            :label="t('tcf_core.auth.login.forgot')"
            fill="link"
            :to="{ name: 'forgot-password' }"
          />
        </Stack>
        <Button
          :label="t('tcf_core.auth.login.submit')"
          :loading-label="t('tcf_core.auth.login.submitting')"
          :loading="pending"
          type="submit"
          severity="primary"
          fill="solid"
          size="l"
          full-width
        />
      </Stack>
    </Form>
  </section>
</template>

<style scoped lang="scss" src="./LoginView.scss"></style>
