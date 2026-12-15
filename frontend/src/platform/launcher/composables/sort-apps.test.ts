import { describe, expect, it } from "vitest";

import { sortApps } from "./sort-apps";

const app = (title: string) => ({ id: title.toLowerCase(), title, icon: "apps", route: "/" });

describe("sortApps", () => {
  it("orders by the shown title, A to Z, ignoring case and accents", () => {
    const apps = [app("zeta"), app("Élan"), app("alpha"), app("Beta")];
    expect(sortApps(apps, (a) => a.title, "en").map((a) => a.title)).toEqual([
      "alpha",
      "Beta",
      "Élan",
      "zeta",
    ]);
  });

  it("follows the language's collation", () => {
    const apps = [app("Zoo"), app("Äpfel"), app("Bahn")];
    expect(sortApps(apps, (a) => a.title, "sv").map((a) => a.title)).toEqual([
      "Bahn",
      "Zoo",
      "Äpfel",
    ]);
  });

  it("does not change the list it is given", () => {
    const apps = [app("b"), app("a")];
    sortApps(apps, (a) => a.title, "en");
    expect(apps.map((a) => a.title)).toEqual(["b", "a"]);
  });
});
