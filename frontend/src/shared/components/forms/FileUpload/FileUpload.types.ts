import type { TextOverrides } from "@shared/i18n";
import type { FieldControlProps } from "@shared/composables";

/** A file stored on the server: what the form submits (its reference). */
export interface UploadedFile {
  /** The server's reference (a File name or id). */
  id: string;
  name: string;
  size?: number;
  type?: string;
  /** Where to open it (and preview it, for images). */
  url?: string;
}

export interface UploadContext {
  /** Report progress, 0–1. */
  onProgress: (fraction: number) => void;
  /** Aborted when the user removes the file while it uploads. */
  signal: AbortSignal;
}

/**
 * Sends one file to the feature's endpoint (BE-FILE-005) and resolves to the
 * stored file; a rejection's message is shown on the file's row.
 */
export type UploadFunction = (file: File, context: UploadContext) => Promise<UploadedFile>;

/** field: one file in a form field; dropzone: a drop zone and a list; images: previews. */
export type FileUploadDisplay = "field" | "dropzone" | "images";

export interface FileUploadProps extends Omit<FieldControlProps, "size"> {
  modelValue?: readonly UploadedFile[];
  upload: UploadFunction;
  display?: FileUploadDisplay;
  /** Accepted types, as the input's accept: ".pdf,.step,image/*". */
  accept?: string;
  /** Largest file, in bytes. */
  maxSize?: number;
  /** Most files (1 for a single file; the field display is always 1). */
  maxFiles?: number;
  name?: string;
  /** Replaces built-in texts (FE-I18N-005): keys under `common`, e.g. { "badge…": "…" }. */
  texts?: TextOverrides<"badge" | "button" | "close" | "form" | "loading">;
}
