<script setup lang="ts">
// File upload (05.27): attach files in a form. Files upload as soon as they
// are added (through the feature's endpoint) and the form submits their
// references. Three displays: a field for one file (label, helper, error,
// 36 high, a Browse button); a drop zone with a list of rows (progress,
// done, error with Retry); and image previews (one with Replace and Remove,
// or a grid of thumbnails with an Add tile, reordered by dragging or by the
// keyboard: Space picks up, arrows move). Types, size and count are checked
// before uploading; the limits belong in the helper. On phones Browse opens
// the system picker (no drag and drop) and images offer camera, library and
// files in a sheet. A native file input labelled by the field; each row is
// a status, its progress announced politely.
import { computed, onBeforeUnmount, ref, watch } from "vue";

import { announce, useFieldControl, usePhone, useTexts } from "@shared/composables";
import { acceptsFile, formatBytes, formatPercent, isPreviewableImage } from "@shared/utils";

import { BottomSheet } from "../../overlays/BottomSheet";
import { Button } from "../../primitives/Button";
import { Icon } from "../../primitives/Icon";
import { Spinner } from "../../primitives/Spinner";
import { FieldBox } from "../FieldBox";

import type { FileUploadProps, UploadedFile } from "./FileUpload.types";

const props = withDefaults(defineProps<FileUploadProps>(), {
  modelValue: () => [],
  display: "field",
  accept: undefined,
  maxSize: undefined,
  maxFiles: undefined,
  name: undefined,
  id: undefined,
  ariaLabel: undefined,
  invalid: undefined,
  disabled: undefined,
  readonly: undefined,
  required: undefined,
  variant: undefined,
  fluid: undefined,
});

const emit = defineEmits<{
  "update:modelValue": [value: UploadedFile[]];
  change: [value: UploadedFile[]];
}>();

const { t, locale } = useTexts(() => props.texts);
const control = useFieldControl(props, "file");
const phone = usePhone();

const input = ref<HTMLInputElement>();
const cameraInput = ref<HTMLInputElement>();
const libraryInput = ref<HTMLInputElement>();

const limit = computed(() => (props.display === "field" ? 1 : (props.maxFiles ?? Infinity)));
const single = computed(() => limit.value === 1);
const locked = computed(() => control.disabled.value || control.readonly.value);

// --- Entries: stored files and files on their way ----------------------------------

interface Entry {
  key: string;
  name: string;
  size?: number;
  type?: string;
  status: "uploading" | "done" | "error";
  progress: number;
  error?: string;
  file?: File;
  preview?: string;
  result?: UploadedFile;
  controller?: AbortController;
}

let counter = 0;
const entries = ref<Entry[]>([]);

function fromStored(file: UploadedFile): Entry {
  counter += 1;
  return {
    key: `stored-${file.id}-${counter}`,
    name: file.name,
    size: file.size,
    type: file.type,
    status: "done",
    progress: 1,
    preview: file.type?.startsWith("image/") || props.display === "images" ? file.url : undefined,
    result: file,
  };
}

// Keep the entries in step with the value set from outside.
watch(
  () => props.modelValue,
  (value) => {
    const ids = new Set(value.map((file) => file.id));
    const kept = entries.value.filter((entry) => !entry.result || ids.has(entry.result.id));
    const known = new Set(kept.map((entry) => entry.result?.id).filter(Boolean));
    const added = value.filter((file) => !known.has(file.id)).map(fromStored);
    const order = new Map(value.map((file, index) => [file.id, index]));
    entries.value = [...kept, ...added].sort((a, b) => {
      const left = a.result ? (order.get(a.result.id) ?? 0) : Infinity;
      const right = b.result ? (order.get(b.result.id) ?? 0) : Infinity;
      return left - right;
    });
  },
  { immediate: true },
);

function emitValue(list: UploadedFile[]): void {
  emit("update:modelValue", list);
  emit("change", list);
}

const stored = () =>
  entries.value
    .filter((entry) => entry.status === "done" && entry.result)
    .map((entry) => entry.result as UploadedFile);

async function send(entry: Entry): Promise<void> {
  if (!entry.file) return;
  const controller = new AbortController();
  Object.assign(entry, { status: "uploading", progress: 0, error: undefined, controller });
  try {
    const result = await props.upload(entry.file, {
      signal: controller.signal,
      onProgress: (fraction) => {
        const current = entries.value.find((item) => item.key === entry.key);
        if (!current) return;
        current.progress = Math.min(1, Math.max(0, fraction));
        announce(
          t("common.form.file.progress", {
            name: entry.name,
            percent: Math.round(current.progress * 100),
          }),
          {
            key: `upload-${entry.key}`,
            interval: 2000,
          },
        );
      },
    });
    const current = entries.value.find((item) => item.key === entry.key);
    if (!current || controller.signal.aborted) return;
    Object.assign(current, { status: "done", progress: 1, result, controller: undefined });
    announce(t("common.form.file.uploaded", { name: entry.name }));
    emitValue(stored());
  } catch (error) {
    const current = entries.value.find((item) => item.key === entry.key);
    if (!current || controller.signal.aborted) return;
    const reason = error instanceof Error ? error.message : String(error);
    Object.assign(current, { status: "error", error: reason, controller: undefined });
    announce(t("common.form.file.failed", { name: entry.name, reason }), {
      politeness: "assertive",
    });
  }
}

/** Check and add FILES; in a single field a new file replaces the old one. */
function add(files: readonly File[]): void {
  if (locked.value || !files.length) return;
  control.setError(undefined);
  if (single.value) entries.value.forEach((entry) => drop(entry, false));
  const room = single.value ? 1 : limit.value - entries.value.length;
  if (files.length > room) {
    control.setError(t("common.form.file.tooMany", { max: limit.value }));
  }
  for (const file of files.slice(0, Math.max(0, room))) {
    counter += 1;
    const entry: Entry = {
      key: `new-${counter}`,
      name: file.name,
      size: file.size,
      type: file.type,
      status: "uploading",
      progress: 0,
      file,
      preview: isPreviewableImage(file) ? URL.createObjectURL(file) : undefined,
    };
    let problem: string | undefined;
    if (!acceptsFile(file, props.accept)) problem = t("common.form.file.wrongType");
    else if (props.maxSize !== undefined && file.size > props.maxSize) {
      problem = t("common.form.file.tooLarge", { max: formatBytes(props.maxSize, locale.value) });
    }
    if (problem) {
      Object.assign(entry, { status: "error", error: problem });
      if (single.value) control.setError(problem);
    }
    entries.value.push(entry);
    announce(file.name);
    if (!problem) void send(entries.value.at(-1) as Entry);
  }
}

function drop(entry: Entry, emitChange = true): void {
  entry.controller?.abort();
  if (entry.preview && entry.file) URL.revokeObjectURL(entry.preview);
  entries.value = entries.value.filter((item) => item.key !== entry.key);
  if (emitChange && entry.result) emitValue(stored());
}

function remove(entry: Entry): void {
  if (locked.value) return;
  drop(entry);
  control.setError(undefined);
  announce(t("common.form.file.remove", { name: entry.name }));
}

function retry(entry: Entry): void {
  if (entry.file && !locked.value) void send(entry);
}

onBeforeUnmount(() => {
  for (const entry of entries.value) {
    entry.controller?.abort();
    if (entry.preview && entry.file) URL.revokeObjectURL(entry.preview);
  }
});

// --- Choosing ---------------------------------------------------------------------------

function browse(source: "files" | "camera" | "library" = "files"): void {
  if (locked.value) return;
  sheet.value = false;
  const target = new Map([
    ["files", input],
    ["camera", cameraInput],
    ["library", libraryInput],
  ]).get(source);
  target?.value?.click();
}

function onChosen(event: Event): void {
  const element = event.target as HTMLInputElement;
  add([...(element.files ?? [])]);
  element.value = "";
}

/** Images on phones: camera, library or files. */
const sheet = ref(false);

function chooseImages(): void {
  if (phone.value) sheet.value = true;
  else browse();
}

// --- Dragging files in (desktop) -----------------------------------------------------

const over = ref(false);
let depth = 0;

function onDragenter(event: DragEvent): void {
  if (locked.value || phone.value || !event.dataTransfer?.types.includes("Files")) return;
  event.preventDefault();
  depth += 1;
  over.value = true;
}

function onDragover(event: DragEvent): void {
  if (!over.value) return;
  event.preventDefault();
  if (event.dataTransfer) event.dataTransfer.dropEffect = "copy";
}

function onDragleave(): void {
  depth = Math.max(0, depth - 1);
  if (depth === 0) over.value = false;
}

function onDrop(event: DragEvent): void {
  if (!over.value) return;
  event.preventDefault();
  depth = 0;
  over.value = false;
  add([...(event.dataTransfer?.files ?? [])]);
}

// --- Reordering thumbnails ---------------------------------------------------------

const picked = ref<string>();
const dragged = ref<string>();

function moveEntry(key: string, to: number): void {
  const from = entries.value.findIndex((entry) => entry.key === key);
  if (from < 0 || to < 0 || to >= entries.value.length || from === to) return;
  const next = [...entries.value];
  const [moving] = next.splice(from, 1);
  if (!moving) return;
  next.splice(to, 0, moving);
  entries.value = next;
  emitValue(stored());
}

function onThumbKeydown(event: KeyboardEvent, entry: Entry, index: number): void {
  if (locked.value || entries.value.length < 2) return;
  const total = entries.value.length;
  if (event.key === " ") {
    event.preventDefault();
    if (picked.value === entry.key) {
      picked.value = undefined;
      announce(t("common.form.file.dropped", { name: entry.name, position: index + 1 }));
    } else {
      picked.value = entry.key;
      announce(t("common.form.file.pickedUp", { name: entry.name, position: index + 1, total }));
    }
    return;
  }
  if (event.key === "Escape" && picked.value) {
    event.preventDefault();
    picked.value = undefined;
    return;
  }
  if (picked.value !== entry.key) return;
  const steps = new Map([
    ["ArrowLeft", -1],
    ["ArrowUp", -1],
    ["ArrowRight", 1],
    ["ArrowDown", 1],
  ]);
  const step = steps.get(event.key);
  if (step === undefined) return;
  event.preventDefault();
  const to = Math.min(total - 1, Math.max(0, index + step));
  moveEntry(entry.key, to);
  announce(t("common.form.file.moved", { name: entry.name, position: to + 1, total }));
  const target = event.currentTarget as HTMLElement;
  requestAnimationFrame(() => target.focus());
}

function onThumbDragstart(event: DragEvent, entry: Entry): void {
  if (locked.value) return;
  dragged.value = entry.key;
  event.dataTransfer?.setData("text/plain", entry.name);
  if (event.dataTransfer) event.dataTransfer.effectAllowed = "move";
}

function onThumbDragover(event: DragEvent, index: number): void {
  if (!dragged.value) return;
  event.preventDefault();
  moveEntry(dragged.value, index);
}

// --- Display -----------------------------------------------------------------------------

const size = (entry: Entry) =>
  entry.size === undefined
    ? ""
    : entry.status === "uploading"
      ? t("common.form.file.sizeOf", {
          done: formatBytes(entry.size * entry.progress, locale.value),
          total: formatBytes(entry.size, locale.value),
        })
      : formatBytes(entry.size, locale.value);

const fileIcon = (entry: Entry) => {
  if (entry.type?.startsWith("image/")) return "image" as const;
  if (entry.type === "application/pdf" || entry.name.toLowerCase().endsWith(".pdf"))
    return "picture_as_pdf" as const;
  return "description" as const;
};

const first = computed(() => entries.value.at(0));
const full = computed(() => entries.value.length >= limit.value);
const inputId = computed(() =>
  props.display === "field" ? control.id.value : `${control.id.value}-input`,
);
</script>

<template>
  <div
    class="file-upload"
    :data-display="props.display"
    :data-variant="control.variant.value"
    :data-fluid="control.fluid.value || undefined"
    :data-disabled="control.disabled.value || undefined"
    :data-readonly="control.readonly.value || undefined"
    :data-invalid="control.invalid.value || undefined"
    @dragenter="onDragenter"
    @dragover="onDragover"
    @dragleave="onDragleave"
    @drop="onDrop"
  >
    <input
      :id="inputId"
      ref="input"
      class="file-upload-native"
      type="file"
      :accept="props.accept"
      :multiple="!single"
      :disabled="locked"
      :required="control.required.value && !entries.length"
      :aria-labelledby="control.ariaLabel.value ? undefined : control.labelledBy.value"
      :aria-label="control.ariaLabel.value"
      :aria-describedby="control.describedBy.value"
      :aria-invalid="control.invalid.value || undefined"
      @change="onChosen"
    />
    <template v-if="props.display === 'images'">
      <input
        ref="cameraInput"
        class="file-upload-native"
        type="file"
        accept="image/*"
        capture="environment"
        tabindex="-1"
        aria-hidden="true"
        @change="onChosen"
      />
      <input
        ref="libraryInput"
        class="file-upload-native"
        type="file"
        accept="image/*"
        :multiple="!single"
        tabindex="-1"
        aria-hidden="true"
        @change="onChosen"
      />
    </template>

    <!-- One file in a field ------------------------------------------------------------>
    <FieldBox
      v-if="props.display === 'field'"
      :id="inputId"
      class="file-upload-field"
      :variant="control.variant.value"
      :invalid="control.invalid.value"
      :disabled="control.disabled.value"
      :readonly="control.readonly.value"
      :filled="Boolean(first)"
      :fluid="control.fluid.value"
      :data-over="over || undefined"
      @click="!first && browse()"
    >
      <template #leading>
        <button
          v-if="!control.readonly.value"
          type="button"
          class="file-upload-browse"
          tabindex="-1"
          aria-hidden="true"
          :disabled="locked"
          @click.stop="browse()"
        >
          {{ first ? t("common.form.file.replace") : t("common.form.file.browse") }}
        </button>
      </template>
      <span class="file-upload-name" :data-empty="!first || undefined" role="status">
        <template v-if="first">
          <a
            v-if="first.result?.url"
            class="file-upload-link"
            :href="first.result.url"
            target="_blank"
            rel="noopener"
            @click.stop
            >{{ first.name }}</a
          >
          <template v-else>{{ first.name }}</template>
          <span v-if="first.status === 'uploading'" class="file-upload-percent">
            {{ formatPercent(first.progress, locale) }}
          </span>
        </template>
        <template v-else>{{ t("common.form.file.none") }}</template>
      </span>
      <template #trailing>
        <Spinner v-if="first?.status === 'uploading'" size="s" decorative />
        <Icon
          v-else-if="first?.status === 'done'"
          class="file-upload-done"
          name="check_circle"
          filled
        />
        <button
          v-if="first && !locked"
          type="button"
          class="file-upload-icon-button"
          :aria-label="t('common.form.file.remove', { name: first.name })"
          @click.stop="remove(first)"
        >
          <Icon name="close" size="m" />
        </button>
      </template>
    </FieldBox>

    <!-- Drop zone and list ---------------------------------------------------------------->
    <template v-else-if="props.display === 'dropzone'">
      <div
        v-if="!full && !control.readonly.value"
        class="file-upload-zone"
        :data-over="over || undefined"
      >
        <template v-if="phone">
          <Button
            :label="single ? t('common.form.file.addFile') : t('common.form.file.addFiles')"
            icon="attach_file"
            severity="secondary"
            fill="outlined"
            full-width
            :disabled="locked"
            @click="browse()"
          />
        </template>
        <template v-else>
          <Icon name="upload" size="2xl" />
          <span v-if="over" class="file-upload-zone-text">{{ t("common.form.file.release") }}</span>
          <span v-else class="file-upload-zone-text">
            {{ t("common.form.file.drop") }}
            <button
              type="button"
              class="file-upload-link"
              tabindex="-1"
              aria-hidden="true"
              @click="browse()"
            >
              {{ t("common.form.file.dropLink") }}
            </button>
          </span>
        </template>
      </div>
      <TransitionGroup
        v-if="entries.length"
        tag="ul"
        name="file-upload-row"
        class="file-upload-list"
      >
        <li
          v-for="entry in entries"
          :key="entry.key"
          class="file-upload-row"
          :data-status="entry.status"
          role="status"
        >
          <Icon class="file-upload-type" :name="fileIcon(entry)" size="l" />
          <span class="file-upload-text">
            <a
              v-if="entry.result?.url"
              class="file-upload-link"
              :href="entry.result.url"
              target="_blank"
              rel="noopener"
              >{{ entry.name }}</a
            >
            <span v-else class="file-upload-row-name">{{ entry.name }}</span>
            <span class="file-upload-meta">
              <template v-if="entry.status === 'error'">{{ entry.error }}</template>
              <template v-else>{{ size(entry) }}</template>
            </span>
          </span>
          <span v-if="entry.status === 'uploading'" class="file-upload-progress">
            <span class="file-upload-bar" :style="{ width: `${entry.progress * 100}%` }" />
          </span>
          <Icon
            v-else-if="entry.status === 'done'"
            class="file-upload-done"
            name="check_circle"
            filled
          />
          <Icon v-else class="file-upload-error" name="error" filled />
          <button
            v-if="entry.status === 'error' && entry.file && !locked"
            type="button"
            class="file-upload-icon-button"
            :aria-label="t('common.form.file.retryFile', { name: entry.name })"
            @click="retry(entry)"
          >
            <Icon name="refresh" size="m" />
          </button>
          <button
            v-if="!locked"
            type="button"
            class="file-upload-icon-button"
            :aria-label="t('common.form.file.remove', { name: entry.name })"
            @click="remove(entry)"
          >
            <Icon name="close" size="m" />
          </button>
        </li>
      </TransitionGroup>
    </template>

    <!-- Image previews -------------------------------------------------------------------->
    <template v-else>
      <div v-if="single" class="file-upload-single" :data-over="over || undefined">
        <span class="file-upload-preview">
          <img v-if="first?.preview" :src="first.preview" :alt="first.name" />
          <Icon v-else name="add_photo_alternate" size="2xl" />
          <span v-if="first?.status === 'uploading'" class="file-upload-overlay">
            {{ formatPercent(first.progress, locale) }}
            <span class="file-upload-progress"
              ><span class="file-upload-bar" :style="{ width: `${first.progress * 100}%` }"
            /></span>
          </span>
        </span>
        <span class="file-upload-actions">
          <Button
            v-if="!control.readonly.value"
            :label="first ? t('common.form.file.replace') : t('common.form.file.addFile')"
            severity="secondary"
            fill="outlined"
            size="s"
            :disabled="locked"
            @click="chooseImages"
          />
          <Button
            v-if="first && !locked"
            :label="t('common.form.file.remove', { name: first.name })"
            icon="delete"
            icon-only
            severity="danger"
            fill="text"
            size="s"
            @click="remove(first)"
          />
          <span v-if="first?.status === 'error'" class="file-upload-meta" data-error>{{
            first.error
          }}</span>
        </span>
      </div>
      <ul v-else class="file-upload-grid" :data-over="over || undefined">
        <li
          v-for="(entry, index) in entries"
          :key="entry.key"
          class="file-upload-thumb"
          :data-status="entry.status"
          :data-picked="picked === entry.key || undefined"
          :draggable="!locked && entries.length > 1"
          @dragstart="onThumbDragstart($event, entry)"
          @dragover="onThumbDragover($event, index)"
          @dragend="dragged = undefined"
        >
          <a
            v-if="entry.status === 'done' && (entry.result?.url || entry.preview)"
            class="file-upload-thumb-link"
            :href="entry.result?.url ?? entry.preview"
            target="_blank"
            rel="noopener"
            :aria-label="t('common.form.file.photo', { index: index + 1, name: entry.name })"
            @keydown="onThumbKeydown($event, entry, index)"
          >
            <img v-if="entry.preview" :src="entry.preview" :alt="entry.name" />
            <Icon v-else :name="fileIcon(entry)" size="2xl" />
          </a>
          <span
            v-else
            class="file-upload-thumb-link"
            role="img"
            :aria-label="t('common.form.file.photo', { index: index + 1, name: entry.name })"
          >
            <img v-if="entry.preview" :src="entry.preview" alt="" />
            <Icon v-else :name="fileIcon(entry)" size="2xl" />
          </span>
          <span v-if="entry.status === 'uploading'" class="file-upload-overlay" role="status">
            {{ formatPercent(entry.progress, locale) }}
            <span class="file-upload-progress"
              ><span class="file-upload-bar" :style="{ width: `${entry.progress * 100}%` }"
            /></span>
          </span>
          <span
            v-else-if="entry.status === 'error'"
            class="file-upload-overlay"
            data-error
            role="status"
          >
            <Icon name="error" filled />
            <button
              v-if="entry.file && !locked"
              type="button"
              class="file-upload-link"
              :aria-label="t('common.form.file.retryFile', { name: entry.name })"
              @click="retry(entry)"
            >
              {{ t("common.form.file.retry") }}
            </button>
          </span>
          <button
            v-if="!locked"
            type="button"
            class="file-upload-thumb-remove"
            :aria-label="t('common.form.file.removePhoto', { index: index + 1 })"
            @click="remove(entry)"
          >
            <Icon name="close" size="s" />
          </button>
        </li>
        <li v-if="!full && !control.readonly.value" class="file-upload-add">
          <button
            type="button"
            class="file-upload-add-button"
            :disabled="locked"
            @click="chooseImages"
          >
            <Icon name="add" size="l" />{{ t("common.form.file.add") }}
          </button>
        </li>
      </ul>
      <p v-if="!single && props.maxFiles" class="file-upload-count">
        {{ t("common.form.file.count", { count: entries.length, max: props.maxFiles }) }}
      </p>
    </template>

    <template v-if="props.name">
      <input
        v-for="file in props.modelValue"
        :key="file.id"
        type="hidden"
        :name="props.name"
        :value="file.id"
      />
    </template>

    <BottomSheet
      v-if="props.display === 'images'"
      :open="sheet"
      :title="control.label.value || t('common.form.file.add')"
      @update:open="(next: boolean) => (sheet = next)"
    >
      <div class="file-upload-sources">
        <Button
          :label="t('common.form.file.camera')"
          icon="photo_camera"
          fill="text"
          full-width
          @click="browse('camera')"
        />
        <Button
          :label="t('common.form.file.library')"
          icon="photo_library"
          fill="text"
          full-width
          @click="browse('library')"
        />
        <Button
          :label="t('common.form.file.files')"
          icon="folder_open"
          fill="text"
          full-width
          @click="browse('files')"
        />
      </div>
    </BottomSheet>
  </div>
</template>

<style scoped lang="scss" src="./FileUpload.scss"></style>
