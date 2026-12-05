import { describe, expect, it } from "vitest";

import { acceptsFile, formatBytes, isPreviewableImage } from "./files";

describe("files (05.27)", () => {
  it("writes sizes as people read them", () => {
    expect(formatBytes(512, "en")).toBe("512 B");
    expect(formatBytes(2_400_000, "en")).toBe("2.4 MB");
    expect(formatBytes(2_400_000, "it")).toBe("2,4 MB");
    expect(formatBytes(150_000, "en")).toBe("150 kB");
    expect(formatBytes(5e12, "en")).toBe("5,000 GB");
  });

  it("matches the accept list", () => {
    const pdf = { name: "Drawing.PDF", type: "application/pdf" };
    const photo = { name: "photo.jpg", type: "image/jpeg" };
    expect(acceptsFile(pdf)).toBe(true);
    expect(acceptsFile(pdf, ".pdf, .step")).toBe(true);
    expect(acceptsFile(photo, "image/*")).toBe(true);
    expect(acceptsFile(photo, "application/pdf")).toBe(false);
    expect(acceptsFile(pdf, "application/pdf")).toBe(true);
  });

  it("knows previewable images", () => {
    expect(isPreviewableImage({ type: "image/png" })).toBe(true);
    expect(isPreviewableImage({ type: "image/tiff" })).toBe(false);
  });
});
