import { enableAutoUnmount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";

import { render } from "@tests/utils/render";
import { tk } from "@tests/utils/texts";

import ConnectionBanner from "./ConnectionBanner.vue";

const announce = vi.hoisted(() => vi.fn());
vi.mock("@shared/composables", async (original) => ({
  ...(await original<typeof import("@shared/composables")>()),
  announce,
}));

enableAutoUnmount(afterEach);

describe("ConnectionBanner (FE-CACHE-005)", () => {
  it("shows nothing while the connection works", () => {
    const banner = render(ConnectionBanner, { props: { offline: false } });
    expect(banner.find(".connection-banner").exists()).toBe(false);
  });

  it("is a warning alert with Try now while the connection is lost", async () => {
    const banner = render(ConnectionBanner, { props: { offline: true } });
    const message = banner.get(".message");
    expect(message.attributes("role")).toBe("alert");
    expect(message.attributes("data-severity")).toBe("warning");
    expect(message.text()).toContain(tk("common.connection.lost"));
    expect(await axe(banner.element)).toHaveNoViolations();
  });

  it("emits retry from Try now", async () => {
    const banner = render(ConnectionBanner, { props: { offline: true } });
    const action = banner
      .findAll("button, a")
      .find((b) => b.text() === tk("common.connection.retry"));
    await action?.trigger("click");
    expect(banner.emitted("retry")).toHaveLength(1);
  });

  it("announces the connection's return", async () => {
    const banner = render(ConnectionBanner, { props: { offline: true } });
    await banner.setProps({ offline: false });
    expect(banner.find(".connection-banner").exists()).toBe(false);
    expect(announce).toHaveBeenCalledWith(tk("common.connection.restored"));
  });

  it("takes text overrides (FE-I18N-005)", () => {
    const banner = render(ConnectionBanner, {
      props: { offline: true, texts: { "connection.lost": "Offline." } },
    });
    expect(banner.text()).toContain("Offline.");
  });
});
