import type { Meta, StoryObj } from "@storybook/vue3-vite";
import { ref } from "vue";

import { FormField } from "../FormField";

import type { UploadFunction, UploadedFile } from "./FileUpload.types";
import FileUpload from "./FileUpload.vue";

/** A pretend upload: progress over about two seconds; files named "fail…" fail. */
const upload: UploadFunction = (file, { onProgress, signal }) =>
  new Promise((resolve, reject) => {
    let done = 0;
    const timer = setInterval(() => {
      done += 0.1;
      onProgress(done);
      if (done < 1) return;
      clearInterval(timer);
      if (file.name.startsWith("fail")) reject(new Error("The server refused the file."));
      else
        resolve({
          id: `${file.name}-${Date.now()}`,
          name: file.name,
          size: file.size,
          type: file.type,
          url: URL.createObjectURL(file),
        });
    }, 200);
    signal.addEventListener("abort", () => clearInterval(timer));
  });

const meta = {
  title: "Forms/FileUpload",
  component: FileUpload,
  tags: ["autodocs"],
  args: { ariaLabel: "Drawing", upload, display: "field" },
  argTypes: { display: { control: "inline-radio", options: ["field", "dropzone", "images"] } },
  render: (args) => ({
    components: { FileUpload },
    setup: () => ({ args, value: ref<UploadedFile[]>([]) }),
    template: `<div style="max-width: 32rem"><FileUpload v-bind="args" v-model="value" /></div>`,
  }),
} satisfies Meta<typeof FileUpload>;

export default meta;
type Story = StoryObj<typeof meta>;

/** One file in a field; a new one replaces it. */
export const Field: Story = {};

/** Drop files or browse; rows show progress, then a tick; failures say why and offer retry (05.29.6). */
export const Dropzone: Story = {
  render: () => ({
    components: { FileUpload, FormField },
    setup: () => ({ value: ref<UploadedFile[]>([]), upload }),
    template: `
      <div style="max-width: 32rem">
        <FormField label="Drawings" helper="PDF, DXF or STEP · up to 50 MB">
          <FileUpload v-model="value" display="dropzone" accept=".pdf,.dxf,.step" :max-size="50 * 1024 * 1024" :max-files="5" :upload="upload" />
        </FormField>
      </div>`,
  }),
};

/** Thumbnails: Space picks one up, the arrows move it, Space drops it; or drag. */
export const Images: Story = {
  args: { display: "images", accept: "image/*", maxFiles: 6, ariaLabel: "Photos" },
};
