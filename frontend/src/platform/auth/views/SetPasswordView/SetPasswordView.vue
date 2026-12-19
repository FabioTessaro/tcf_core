<script setup lang="ts">
// Set password (FE-SHELL-010): the page reset emails lead to. The link's key
// is checked first; then the new password twice, with the strength meter as a
// hint (Frappe's policy decides, and its feedback shows under the field). An
// invalid or expired link gets one message and a way to ask for a new one.
//
// Password managers: a real form with the account's email as a hidden
// username field and both fields as new-password, then a full page load to
// the launcher, so browsers offer to save the new password for that account.
import { reactive } from "vue";
import { useI18n } from "vue-i18n";
import { useRoute, useRouter } from "vue-router";

import { Message } from "@shared/components/feedback";
import { Form, FormField, InputPassword } from "@shared/components/forms";
import { Stack } from "@shared/components/layout";
import { Button, Spinner } from "@shared/components/primitives";

import { useSetPassword } from "../../composables/useSetPassword";

const { t } = useI18n();
const route = useRoute();
const router = useRouter();
const key = typeof route.query.key === "string" ? route.query.key : undefined;
const expired = route.query.expired === "1";
const data = reactive({ password: "", confirm: "" });
const { step, email, pending, message, errors, check, save } = useSetPassword(
  key,
  router.resolve({ name: "launcher" }).href,
);
</script>

<template>
  <section class="set-password-view" aria-labelledby="set-password-title">
    <Transition name="set-step" mode="out-in">
      <div :key="step" class="set-password-view-step">
        <header class="set-password-view-head">
          <h1 id="set-password-title" class="set-password-view-title">
            {{
              step === "invalid"
                ? t("tcf_core.auth.set_password.invalid_title")
                : t("tcf_core.auth.set_password.title")
            }}
          </h1>
          <template v-if="step === 'form'">
            <p class="set-password-view-intro">
              {{
                expired
                  ? t("tcf_core.auth.set_password.intro_expired")
                  : t("tcf_core.auth.set_password.intro")
              }}
            </p>
            <p class="set-password-view-account">
              {{ t("tcf_core.auth.set_password.account", { email }) }}
            </p>
          </template>
        </header>

        <div v-if="step === 'checking'" class="set-password-view-checking" role="status">
          <Spinner size="m" decorative />
          <span>{{ t("tcf_core.auth.set_password.checking") }}</span>
        </div>

        <Stack v-else-if="step === 'offline'" gap="5">
          <Message severity="danger" :text="t('common.shell.network')" />
          <Button
            :label="t('tcf_core.auth.set_password.retry')"
            severity="secondary"
            fill="outlined"
            size="l"
            full-width
            @click="check"
          />
        </Stack>

        <Stack v-else-if="step === 'invalid'" gap="5">
          <Message severity="warning" :text="t('errors.core.auth.reset_link_invalid')" />
          <Button
            :label="t('tcf_core.auth.set_password.request_new')"
            severity="primary"
            fill="solid"
            size="l"
            full-width
            :to="{ name: 'forgot-password' }"
          />
        </Stack>

        <Form v-else :errors="errors" :message="message" fluid @submit="save({ ...data })">
          <Stack gap="5">
            <!-- The account the password is for, read by password managers only. -->
            <input
              class="set-password-view-username"
              type="email"
              name="email"
              autocomplete="username"
              :value="email"
              readonly
              hidden
            />
            <FormField :label="t('tcf_core.auth.set_password.password')" name="password" required>
              <InputPassword v-model="data.password" autocomplete="new-password" meter />
            </FormField>
            <FormField :label="t('tcf_core.auth.set_password.confirm')" name="confirm" required>
              <InputPassword
                v-model="data.confirm"
                autocomplete="new-password"
                :matches="data.password"
              />
            </FormField>
            <Button
              :label="t('tcf_core.auth.set_password.submit')"
              :loading-label="t('tcf_core.auth.set_password.submitting')"
              :loading="pending"
              type="submit"
              severity="primary"
              fill="solid"
              size="l"
              full-width
            />
          </Stack>
        </Form>
      </div>
    </Transition>

    <Button
      class="set-password-view-back"
      :label="t('tcf_core.auth.forgot_password.back')"
      icon="arrow_back"
      fill="link"
      :to="{ name: 'login' }"
    />
  </section>
</template>

<style scoped lang="scss" src="./SetPasswordView.scss"></style>
