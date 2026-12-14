import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";

import ForgotPasswordView from "./ForgotPasswordView.vue";

describe("ForgotPasswordView", () => {
  it("renders", () => {
    expect(mount(ForgotPasswordView).exists()).toBe(true);
  });
});
