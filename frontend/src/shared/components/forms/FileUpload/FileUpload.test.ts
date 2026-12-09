import { enableAutoUnmount, flushPromises } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { nextTick } from "vue";

import { renderInField } from "@tests/utils/field";
import { render } from "@tests/utils/render";
import { tk } from "@tests/utils/texts";

import FileUpload from "./FileUpload.vue";
import type { UploadContext, UploadedFile } from "./FileUpload.types";

enableAutoUnmount(afterEach);
afterEach(() => {
  document.body.innerHTML = "";
  vi.unstubAllGlobals();
});

const pdf = (name = "report.pdf", size = 2048) =>
  new File([new Uint8Array(size)], name, { type: "application/pdf" });

/** An upload that waits until finish() or fail() is called. */
function pending() {
  const calls: {
    file: File;
    context: UploadContext;
    finish: () => void;
    fail: (message: string) => void;
  }[] = [];
  const upload = (file: File, context: UploadContext) =>
    new Promise<UploadedFile>((resolve, reject) => {
      calls.push({
        file,
        context,
        finish: () => resolve({ id: file.name, name: file.name, size: file.size, type: file.type }),
        fail: (message) => reject(new Error(message)),
      });
    });
  return { upload, calls };
}

function choose(input: HTMLInputElement, files: File[]): void {
  Object.defineProperty(input, "files", { value: files, configurable: true });
  input.dispatchEvent(new Event("change"));
}

describe("FileUpload (05.27)", () => {
  it("field: one file, its progress, then the stored value", async () => {
    const { upload, calls } = pending();
    const wrapper = render(FileUpload, { props: { ariaLabel: "Report", upload, modelValue: [] } });
    expect(wrapper.text()).toContain(tk("common.form.file.none"));
    choose(wrapper.get("input[type=file]").element as HTMLInputElement, [pdf()]);
    await nextTick();
    calls.at(0)?.context.onProgress(0.5);
    await nextTick();
    expect(wrapper.get(".file-upload-percent").text()).toContain("50");
    calls.at(0)?.finish();
    await flushPromises();
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual([
      [{ id: "report.pdf", name: "report.pdf", size: 2048, type: "application/pdf" }],
    ]);
    expect(await axe(wrapper.element)).toHaveNoViolations();
  });

  it("dropzone: drag and drop, a failure retries, remove", async () => {
    const { upload, calls } = pending();
    const wrapper = render(FileUpload, {
      props: { ariaLabel: "Files", upload, display: "dropzone", modelValue: [] },
    });
    const root = wrapper.get(".file-upload");
    const dataTransfer = {
      types: ["Files"],
      files: [pdf("a.pdf"), pdf("b.pdf")],
      dropEffect: "none",
    };
    await root.trigger("dragenter", { dataTransfer });
    expect(wrapper.text()).toContain(tk("common.form.file.release"));
    await root.trigger("dragover", { dataTransfer });
    await root.trigger("drop", { dataTransfer });
    expect(wrapper.findAll(".file-upload-row")).toHaveLength(2);
    calls.at(0)?.fail("Server error.");
    calls.at(1)?.finish();
    await flushPromises();
    expect(wrapper.text()).toContain("Server error.");
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual([
      [expect.objectContaining({ id: "b.pdf" })],
    ]);
    await wrapper
      .get(`button[aria-label='${tk("common.form.file.retryFile", { name: "a.pdf" })}']`)
      .trigger("click");
    calls.at(2)?.finish();
    await flushPromises();
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toHaveLength(1);
    expect(wrapper.emitted("update:modelValue")?.at(-1)?.at(0)).toHaveLength(2);
    await wrapper
      .get(`button[aria-label='${tk("common.form.file.remove", { name: "a.pdf" })}']`)
      .trigger("click");
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual([
      [expect.objectContaining({ id: "b.pdf" })],
    ]);
  });

  it("refuses the wrong type, a file too large and too many files", async () => {
    const { upload, calls } = pending();
    const wrapper = renderInField(
      FileUpload,
      [],
      'display="dropzone" accept=".pdf" :max-size="1000" :max-files="2" :upload="upload"',
      "Files",
      { upload },
    );
    const input = wrapper.get("input[type=file]").element as HTMLInputElement;
    choose(input, [
      new File(["x"], "a.txt", { type: "text/plain" }),
      pdf("big.pdf", 5000),
      pdf("c.pdf", 10),
    ]);
    await nextTick();
    expect(wrapper.text()).toContain(tk("common.form.file.wrongType"));
    expect(wrapper.text()).toMatch(/File is over/);
    expect(wrapper.get(".form-field-error").text()).toContain(
      tk("common.form.file.tooMany", { max: 2 }),
    );
    expect(calls).toHaveLength(0);
  });

  it("images: thumbnails reorder with Space and the arrows", async () => {
    vi.stubGlobal("requestAnimationFrame", (callback: () => void) => callback());
    const files = [
      { id: "1", name: "one.jpg", type: "image/jpeg", url: "/one.jpg" },
      { id: "2", name: "two.jpg", type: "image/jpeg", url: "/two.jpg" },
    ];
    const wrapper = render(FileUpload, {
      props: {
        ariaLabel: "Photos",
        upload: pending().upload,
        display: "images",
        modelValue: files,
      },
    });
    const thumbs = () => wrapper.findAll(".file-upload-thumb-link");
    expect(thumbs()).toHaveLength(2);
    await thumbs().at(0)?.trigger("keydown", { key: " " });
    await thumbs().at(0)?.trigger("keydown", { key: "ArrowRight" });
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual([[files[1], files[0]]]);
    await thumbs().at(1)?.trigger("keydown", { key: " " });
    await thumbs().at(1)?.trigger("keydown", { key: "ArrowLeft" });
    expect(wrapper.emitted("update:modelValue")).toHaveLength(1);
    expect(await axe(wrapper.element)).toHaveNoViolations();
  });
});
