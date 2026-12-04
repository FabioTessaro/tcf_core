import { afterEach, describe, expect, it } from "vitest";
import { defineComponent, effectScope, h } from "vue";

import { openDialog, resetDialogs, useDialog, useDialogQueue } from "./useDialog";

const Picker = defineComponent({ render: () => h("div") });

afterEach(() => resetDialogs());

describe("useDialog (08.04.2)", () => {
  it("queues requests first in, first out, and resolves each with its result", async () => {
    const scope = effectScope();
    const queue = scope.run(() => useDialogQueue());
    const first = openDialog<string>(Picker, { props: { kind: "part" } });
    const second = useDialog().open(Picker);
    expect(queue?.current.value?.props).toEqual({ kind: "part" });
    queue?.current.value?.settle("INL-0421");
    await expect(first).resolves.toBe("INL-0421");
    expect(queue?.current.value?.props).toEqual({});
    queue?.current.value?.settle(undefined);
    await expect(second).resolves.toBeUndefined();
    expect(queue?.current.value).toBeUndefined();
    scope.stop();
  });

  it("remembers where focus returns: the control focused when asked, or a chosen one", () => {
    const button = document.createElement("button");
    document.body.append(button);
    button.focus();
    const target = document.createElement("input");
    void openDialog(Picker);
    void openDialog(Picker, { returnFocus: target });
    const scope = effectScope();
    const queue = scope.run(() => useDialogQueue());
    expect(queue?.current.value?.returnFocus).toBe(button);
    queue?.current.value?.settle(undefined);
    expect(queue?.current.value?.returnFocus).toBe(target);
    // Settling twice does nothing.
    const request = queue?.current.value;
    request?.settle(undefined);
    request?.settle(undefined);
    scope.stop();
    button.remove();
  });
});
