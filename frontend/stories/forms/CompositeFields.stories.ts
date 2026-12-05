// Forms · composite fields (05.29): recipes, not components. Each one is
// built from the library's own controls, which keep their states and keys;
// the recipe only adds the logic between them. Copy the pattern into the
// feature that needs it. Groups & toolbars (05.29.4) and the steps flow of
// 05.29.6 come with the navigation components.
import type { Meta, StoryObj } from "@storybook/vue3-vite";
import { computed, ref, watch } from "vue";

import {
  Checkbox,
  DatePicker,
  FileUpload,
  FormField,
  InputGroup,
  InputGroupAddon,
  InputNumber,
  InputTags,
  InputText,
  RadioButton,
  RadioGroup,
  Rating,
  Select,
  SelectButton,
  Slider,
  TextArea,
  ToggleSwitch,
  type DateRange,
  type UploadFunction,
  type UploadedFile,
} from "@shared/components/forms";
import { Avatar, Button, Icon, Tag } from "@shared/components/primitives";
import { useToast } from "@shared/composables";

const meta = { title: "Forms/Composite fields" } satisfies Meta;
export default meta;
type Story = StoryObj;

const column = "display: grid; gap: var(--space-6); max-width: 32rem; padding-bottom: 20rem";

/** 05.29.1 · Values & ranges: a quantity with its unit, a range with presets, min–max with a slider, a nominal with its tolerance. */
export const ValuesAndRanges: Story = {
  render: () => ({
    components: {
      FormField,
      InputGroup,
      InputGroupAddon,
      InputNumber,
      Select,
      SelectButton,
      DatePicker,
      Slider,
    },
    setup: () => {
      // Quantity with unit: changing the unit converts the value.
      const millimetres = ref<number | null>(2.4);
      const unit = ref<"mm" | "in">("mm");
      const units = [
        { value: "mm", label: "mm" },
        { value: "in", label: "in" },
      ];
      const shown = computed({
        get: () =>
          millimetres.value === null
            ? null
            : unit.value === "mm"
              ? millimetres.value
              : Math.round((millimetres.value / 25.4) * 1000) / 1000,
        set: (value: number | null) =>
          (millimetres.value = value === null ? null : unit.value === "mm" ? value : value * 25.4),
      });
      const other = computed(() =>
        millimetres.value === null
          ? ""
          : unit.value === "mm"
            ? `= ${(millimetres.value / 25.4).toFixed(3)} in`
            : `= ${millimetres.value.toFixed(2)} mm`,
      );

      // Date range with presets: editing the dates switches to Custom.
      const preset = ref("7");
      const presets = [
        { value: "0", label: "Today" },
        { value: "7", label: "7 days" },
        { value: "30", label: "30 days" },
        { value: "custom", label: "Custom" },
      ];
      const iso = (date: Date) => date.toLocaleDateString("sv");
      const rangeFor = (days: number): DateRange => {
        const end = new Date();
        const start = new Date();
        start.setDate(end.getDate() - days);
        return { start: iso(start), end: iso(end) };
      };
      const range = ref<DateRange | null>(rangeFor(7));
      watch(preset, (value) => {
        if (value !== "custom") range.value = rangeFor(Number(value));
      });
      const editRange = (value: DateRange | null) => {
        range.value = value;
        preset.value = "custom";
      };

      // Min – max with slider: both ways, min never past max.
      const pressure = ref<[number, number]>([2, 7.5]);
      const setMin = (value: number | null) =>
        (pressure.value = [Math.min(value ?? 0, pressure.value[1]), pressure.value[1]]);
      const setMax = (value: number | null) =>
        (pressure.value = [pressure.value[0], Math.max(value ?? 10, pressure.value[0])]);

      // Nominal + tolerance: the limits are worked out below.
      const nominal = ref<number | null>(12);
      const upper = ref<number | null>(0.05);
      const lower = ref<number | null>(-0.02);
      const limits = computed(() =>
        nominal.value === null
          ? ""
          : `Limits ${(nominal.value + (lower.value ?? 0)).toFixed(3)} – ${(nominal.value + (upper.value ?? 0)).toFixed(3)} mm`,
      );

      return {
        shown,
        unit,
        units,
        other,
        preset,
        presets,
        range,
        editRange,
        pressure,
        setMin,
        setMax,
        nominal,
        upper,
        lower,
        limits,
      };
    },
    template: `
      <div style="${column}">
        <FormField label="Wall thickness" :helper="other">
          <InputGroup>
            <InputNumber v-model="shown" :step="0.01" :min-fraction-digits="2" />
            <InputGroupAddon kind="control"><Select v-model="unit" :options="units" aria-label="Unit" /></InputGroupAddon>
          </InputGroup>
        </FormField>

        <FormField label="Period" group>
          <div style="flex: 1; display: grid; gap: var(--space-2)">
            <SelectButton v-model="preset" :options="presets" aria-label="Preset" />
            <DatePicker :model-value="range" mode="range" aria-label="Dates" @update:model-value="editRange" />
          </div>
        </FormField>

        <FormField label="Pressure range" group>
          <div style="flex: 1; display: grid; gap: var(--space-3)">
            <div style="display: flex; gap: var(--space-3); align-items: center">
              <InputNumber :model-value="pressure[0]" aria-label="Minimum" suffix="bar" :step="0.5" :min="0" :max="10" @update:model-value="setMin" />
              <span aria-hidden="true">–</span>
              <InputNumber :model-value="pressure[1]" aria-label="Maximum" suffix="bar" :step="0.5" :min="0" :max="10" @update:model-value="setMax" />
            </div>
            <Slider v-model="pressure" :min="0" :max="10" :step="0.5" aria-label="Pressure" fluid />
          </div>
        </FormField>

        <FormField label="Bore diameter" :helper="limits">
          <InputGroup>
            <InputNumber v-model="nominal" :min-fraction-digits="3" :step="0.001" aria-label="Nominal" />
            <InputNumber v-model="upper" :min-fraction-digits="3" :step="0.001" aria-label="Upper deviation" prefix="+" />
            <InputNumber v-model="lower" :min-fraction-digits="3" :step="0.001" aria-label="Lower deviation" />
            <InputGroupAddon>mm</InputGroupAddon>
          </InputGroup>
        </FormField>
      </div>`,
  }),
};

/** 05.29.2 · Search & structure: filters on a search, a group revealed by a switch, repeatable rows, a people picker. */
export const SearchAndStructure: Story = {
  render: () => ({
    components: {
      FormField,
      InputText,
      Select,
      ToggleSwitch,
      InputNumber,
      InputTags,
      Button,
      Avatar,
    },
    setup: () => {
      const toast = useToast();
      const query = ref("");
      const division = ref<string | null>(null);
      const status = ref<string[]>([]);
      const divisions = ["Powertrain", "Aero", "Chassis"].map((name) => ({
        value: name,
        label: name,
      }));
      const statuses = ["Draft", "In review", "Released"].map((name) => ({
        value: name,
        label: name,
      }));
      const clearAll = () => {
        query.value = "";
        division.value = null;
        status.value = [];
      };

      const override = ref(false);
      const leadTime = ref<number | null>(18);

      const rows = ref([
        { key: 1, part: "TCF-INL-0420", quantity: 2 as number | null },
        { key: 2, part: "TCF-INL-0431", quantity: 4 as number | null },
      ]);
      let next = 3;
      const addRow = () => {
        rows.value.push({ key: next, part: "", quantity: 1 });
        const key = next;
        next += 1;
        setTimeout(() => document.getElementById(`row-${key}`)?.focus());
      };
      const removeRow = (index: number) => {
        const [row] = rows.value.splice(index, 1);
        if (!row) return;
        toast.show({
          summary: `${row.part || "Row"} removed`,
          actions: [{ label: "Undo", run: () => rows.value.splice(index, 0, row) }],
        });
      };

      const people = ref(["M. Rossi", "L. Bianchi"]);
      const directory = ["M. Rossi", "L. Bianchi", "G. Conti", "G. Ferri", "A. Russo", "S. Marino"];

      return {
        query,
        division,
        status,
        divisions,
        statuses,
        clearAll,
        override,
        leadTime,
        rows,
        addRow,
        removeRow,
        people,
        directory,
      };
    },
    template: `
      <div style="${column}">
        <div style="display: grid; gap: var(--space-2)">
          <InputText v-model="query" type="search" icon="search" clearable aria-label="Search parts" placeholder="Search parts" />
          <div style="display: flex; gap: var(--space-2); flex-wrap: wrap; align-items: center">
            <Select v-model="division" :options="divisions" aria-label="Division" placeholder="Division" size="s" clearable :fluid="false" />
            <Select v-model="status" :options="statuses" aria-label="Status" placeholder="Status" size="s" multiple :fluid="false" />
            <Button label="Clear all" fill="text" size="s" @click="clearAll" />
          </div>
        </div>

        <div style="display: grid; gap: var(--space-3)">
          <ToggleSwitch v-model="override" label="Override supplier lead time" description="Use a custom value for this order." />
          <div v-if="override" style="padding-inline-start: var(--space-4); border-inline-start: var(--line-mark) solid var(--color-accent)">
            <FormField label="Lead time"><InputNumber v-model="leadTime" suffix="days" :min="1" /></FormField>
          </div>
        </div>

        <FormField label="Parts" group>
          <div style="flex: 1; display: grid; gap: var(--space-2)">
            <div v-for="(row, index) in rows" :key="row.key" style="display: flex; gap: var(--space-2); align-items: center">
              <InputText :id="'row-' + row.key" v-model="row.part" mono :aria-label="'Part number, row ' + (index + 1)" />
              <InputNumber v-model="row.quantity" :min="1" :aria-label="'Quantity, row ' + (index + 1)" :fluid="false" :chars="4" />
              <Button :label="'Remove row ' + (index + 1)" icon="delete" icon-only fill="text" @click="removeRow(index)" />
            </div>
            <div><Button label="Add part" icon="add" fill="text" @click="addRow" /></div>
          </div>
        </FormField>

        <FormField label="Reviewers">
          <InputTags v-model="people" :suggestions="directory" placeholder="Add a person" />
        </FormField>
        <div style="display: flex; gap: var(--space-2)">
          <Avatar v-for="person in people" :key="person" :name="person" size="s" />
        </div>
      </div>`,
  }),
};

/** 05.29.3 · Buttons & actions: an action in the label row, a copy field, a comment composer. (Inline edit: Forms/Inplace.) */
export const ButtonsAndActions: Story = {
  render: () => ({
    components: { FormField, InputText, InputGroup, InputGroupAddon, TextArea, Button },
    setup: () => {
      const part = ref("");
      const generate = () => (part.value = "TCF-INL-0421");
      const link = "https://portal.example.com/p/INL-0420";
      const copied = ref(false);
      const copy = async () => {
        await navigator.clipboard?.writeText(link).catch(() => undefined);
        copied.value = true;
        setTimeout(() => (copied.value = false), 1500);
      };
      const comment = ref("");
      const toast = useToast();
      const send = () => {
        toast.show({ severity: "success", summary: "Comment sent" });
        comment.value = "";
      };
      return { part, generate, link, copied, copy, comment, send };
    },
    template: `
      <div style="${column}">
        <div style="display: grid; gap: var(--space-1)">
          <div style="display: flex; justify-content: space-between; align-items: center">
            <label for="next-number" class="type-field-label">Part number</label>
            <Button label="Generate" icon="auto_awesome" fill="text" size="s" @click="generate" />
          </div>
          <InputText id="next-number" v-model="part" mono aria-describedby="next-number-help" />
          <p id="next-number-help" class="type-caption" style="margin: 0; color: var(--color-ink-muted)">Next free number in the INL series.</p>
        </div>

        <FormField label="Share link">
          <InputGroup>
            <InputText :model-value="link" readonly />
            <InputGroupAddon kind="button">
              <Button :label="copied ? 'Copied' : 'Copy link'" :icon="copied ? 'check' : 'content_copy'" icon-only @click="copy" />
            </InputGroupAddon>
          </InputGroup>
        </FormField>

        <FormField label="Comment">
          <TextArea v-model="comment" :maxlength="1000" counter="always" submit-on-mod-enter placeholder="Write a comment" @submit="send" />
        </FormField>
        <div style="display: flex; justify-content: flex-end">
          <Button label="Send" icon="send" severity="primary" fill="solid" :disabled="!comment.trim()" @click="send" />
        </div>
      </div>`,
  }),
};

/** 05.29.5 · Selection & choice: selectable tiles, a radio with "Other", a rating with a comment. (Select with create: Forms/Select.) */
export const SelectionAndChoice: Story = {
  render: () => ({
    components: {
      FormField,
      Checkbox,
      RadioGroup,
      RadioButton,
      InputText,
      Rating,
      TextArea,
      Button,
      Icon,
    },
    setup: () => {
      const formats = ref(["model"]);
      const tiles = [
        { value: "model", label: "3D model", description: "STEP and native", icon: "view_in_ar" },
        {
          value: "drawing",
          label: "2D drawing",
          description: "PDF and DXF",
          icon: "picture_as_pdf",
        },
        { value: "bom", label: "Bill of materials", description: "XLSX", icon: "description" },
      ];
      const reason = ref("supplier");
      const other = ref("");
      watch(reason, (value) => {
        if (value === "other") setTimeout(() => document.getElementById("reason-other")?.focus());
      });
      const score = ref<number | null>(null);
      const review = ref("");
      const needsComment = computed(() => score.value !== null && score.value < 3);
      return { formats, tiles, reason, other, score, review, needsComment };
    },
    template: `
      <div style="${column}">
        <FormField label="Deliverables" group>
          <div style="flex: 1; display: grid; grid-template-columns: repeat(auto-fit, minmax(9rem, 1fr)); gap: var(--space-3)">
            <label v-for="tile in tiles" :key="tile.value"
              style="display: grid; gap: var(--space-1); padding: var(--space-3); border: var(--line-hair) solid var(--color-line); cursor: pointer"
              :style="formats.includes(tile.value) ? { borderColor: 'var(--color-accent)', background: 'var(--color-accent-subtle)' } : {}">
              <span style="display: flex; justify-content: space-between">
                <Icon :name="tile.icon" size="l" :filled="formats.includes(tile.value)" />
                <Checkbox v-model="formats" :value="tile.value" :aria-label="tile.label" />
              </span>
              <span class="type-body-strong">{{ tile.label }}</span>
              <span class="type-caption" style="color: var(--color-ink-muted)">{{ tile.description }}</span>
            </label>
          </div>
        </FormField>

        <FormField label="Delay reason" group>
          <div style="flex: 1; display: grid; gap: var(--space-2)">
            <RadioGroup v-model="reason">
              <RadioButton value="supplier" label="Supplier delay" />
              <RadioButton value="design" label="Design change" />
              <RadioButton value="other" label="Other" />
            </RadioGroup>
            <div v-if="reason === 'other'" style="padding-inline-start: var(--space-6)">
              <InputText id="reason-other" v-model="other" aria-label="Other reason" required />
            </div>
          </div>
        </FormField>

        <div style="display: grid; gap: var(--space-3)">
          <FormField label="How was the delivery?" group><Rating v-model="score" words /></FormField>
          <FormField v-if="score !== null" label="Comment" :required="needsComment" :optional="!needsComment">
            <TextArea v-model="review" />
          </FormField>
          <div style="display: flex; gap: var(--space-2); justify-content: flex-end">
            <Button label="Skip" fill="text" />
            <Button label="Submit review" severity="primary" fill="solid" :disabled="score === null || (needsComment && !review.trim())" />
          </div>
        </div>
      </div>`,
  }),
};

/** 05.29.6 · Files & flows: a field checked against a service, a release window across zones. (Upload with list: Forms/FileUpload.) */
export const FilesAndFlows: Story = {
  render: () => ({
    components: { FormField, InputText, Button, Tag, DatePicker, FileUpload },
    setup: () => {
      const vat = ref("IT01234567890");
      const checking = ref(false);
      const company = ref<string>();
      const verify = () => {
        checking.value = true;
        setTimeout(() => {
          checking.value = false;
          company.value = "Officine Esempio S.r.l. · Modena";
        }, 800);
      };
      watch(vat, () => (company.value = undefined));

      const release = ref<string | null>("2026-11-28T13:30:00Z");
      const elsewhere = computed(() => {
        if (!release.value) return "";
        const at = new Date(release.value);
        const time = (zone: string) =>
          at.toLocaleTimeString("en-GB", { timeZone: zone, hour: "2-digit", minute: "2-digit" });
        return `= ${time("UTC")} UTC · ${time("America/Detroit")} in Detroit`;
      });

      const files = ref<UploadedFile[]>([]);
      const upload: UploadFunction = (file, { onProgress }) =>
        new Promise((resolve) => {
          let done = 0;
          const timer = setInterval(() => {
            done += 0.25;
            onProgress(done);
            if (done >= 1) {
              clearInterval(timer);
              resolve({ id: file.name, name: file.name, size: file.size, type: file.type });
            }
          }, 250);
        });

      return { vat, checking, company, verify, release, elsewhere, files, upload };
    },
    template: `
      <div style="${column}">
        <FormField label="VAT number" :helper="company">
          <div style="display: flex; gap: var(--space-2); align-items: center">
            <InputText v-model="vat" mono :loading="checking" :status="company ? 'success' : undefined" />
            <Button label="Verify" :loading="checking" @click="verify" />
            <Tag v-if="company" label="Verified" fill="success" cut />
          </div>
        </FormField>

        <FormField label="Release window" :helper="elsewhere">
          <DatePicker v-model="release" mode="datetime" zone="Europe/Rome" show-zone />
        </FormField>

        <FormField label="Drawings" helper="PDF, DXF or STEP">
          <FileUpload v-model="files" display="dropzone" accept=".pdf,.dxf,.step" :upload="upload" />
        </FormField>
      </div>`,
  }),
};
