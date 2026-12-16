import { describe, expect, it, vi } from "vitest";
import { ref } from "vue";

import { RECENT_MAX, useRecentApps } from "./useRecentApps";

const app = (id: string) => ({ id, title: id, icon: "apps", route: `/${id}` });
const apps = ref(["a", "b", "c", "d", "e", "f"].map(app));

describe("useRecentApps", () => {
  it("puts the last opened first, once, keeps at most RECENT_MAX, and saves each", () => {
    const save = vi.fn().mockResolvedValue(undefined);
    const { recent, record } = useRecentApps(ref([]), apps, save);
    for (const id of ["a", "b", "c", "a", "d", "e"]) record(id);
    expect(recent.value.map((a) => a.id)).toEqual(["e", "d", "a", "c"]);
    expect(recent.value).toHaveLength(RECENT_MAX);
    expect(save).toHaveBeenLastCalledWith("e");
    expect(save).toHaveBeenCalledTimes(6);
  });

  it("starts from the account's list and drops apps the user no longer has", () => {
    const { recent } = useRecentApps(ref(["gone", "b", "a"]), apps, vi.fn());
    expect(recent.value.map((a) => a.id)).toEqual(["b", "a"]);
  });

  it("keeps the order when saving fails, without an error", async () => {
    const save = vi.fn().mockRejectedValue(new Error("offline"));
    const { recent, record } = useRecentApps(ref([]), apps, save);
    record("c");
    await Promise.resolve();
    expect(recent.value.map((a) => a.id)).toEqual(["c"]);
  });
});
