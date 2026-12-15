<script setup lang="ts">
// Forgot password (12.01.2): ask for a link, then "check your email" with a
// cooldown before sending again. The answer never says whether the account
// exists (BE-API-022). The new password is chosen on Frappe's own page,
// from the link in the email.
import { reactive } from "vue";
import { useI18n } from "vue-i18n";

import { Message } from "@shared/components/feedback";
import { Form, FormField, InputText } from "@shared/components/forms";
import { Stack } from "@shared/components/layout";
import { Button } from "@shared/components/primitives";

import { clock, useForgotPassword } from "../../composables/useForgotPassword";

const { t } = useI18n();
const data = reactive({ email: "" });
const { step, sentTo, wait, resent, pending, message, errors, send, resend } = useForgotPassword();
</script>

<template>
  <section class="forgot-password-view" aria-labelledby="forgot-title">
    <!-- The request and the sent step swap with a short slide (none with reduced motion). -->
    <Transition name="forgot-step" mode="out-in">
      <div :key="step" class="forgot-password-view-step">
        <header class="forgot-password-view-head">
          <h1 id="forgot-title" class="forgot-password-view-title">
            {{
              step === "request"
                ? t("tcf_core.auth.forgot_password.title")
                : t("tcf_core.auth.forgot_password.sent_title")
            }}
          </h1>
          <p v-if="step === 'request'" class="forgot-password-view-intro">
            {{ t("tcf_core.auth.forgot_password.intro") }}
          </p>
        </header>

        <Form
          v-if="step === 'request'"
          :errors="errors"
          :message="message"
          fluid
          @submit="send({ ...data })"
        >
          <Stack gap="5">
            <FormField :label="t('tcf_core.auth.fields.email')" name="email" required>
              <InputText v-model="data.email" type="email" autocomplete="username" />
            </FormField>
            <Button
              :label="t('tcf_core.auth.forgot_password.submit')"
              :loading-label="t('tcf_core.auth.forgot_password.submitting')"
              :loading="pending"
              type="submit"
              severity="primary"
              fill="solid"
              size="l"
              full-width
            />
          </Stack>
        </Form>

        <Stack v-else gap="5">
          <Message
            severity="success"
            :text="t('tcf_core.auth.forgot_password.sent_text', { email: sentTo })"
          />
          <Message v-if="message" severity="danger" :text="message" />
          <p v-if="resent" class="forgot-password-view-resent" role="status">
            {{ t("tcf_core.auth.forgot_password.resent") }}
          </p>
          <Button
            :label="
              wait > 0
                ? t('tcf_core.auth.forgot_password.resend_in', { time: clock(wait) })
                : t('tcf_core.auth.forgot_password.resend')
            "
            :disabled="wait > 0"
            :loading="pending"
            :loading-label="t('tcf_core.auth.forgot_password.submitting')"
            severity="secondary"
            fill="outlined"
            size="l"
            full-width
            @click="resend"
          />
        </Stack>
      </div>
    </Transition>

    <Button
      class="forgot-password-view-back"
      :label="t('tcf_core.auth.forgot_password.back')"
      icon="arrow_back"
      fill="link"
      :to="{ name: 'login' }"
    />
  </section>
</template>

<style scoped lang="scss" src="./ForgotPasswordView.scss"></style>
