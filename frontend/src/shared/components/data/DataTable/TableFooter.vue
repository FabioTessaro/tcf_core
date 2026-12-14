<script setup lang="ts">
// A table's footer (10.01.5): the paginator, or Load more (phones, the
// phone form, `paging="load-more"`). `label` names what is counted ("Parts
// 1–20 of 240", a tree's roots). Shared by the data and tree tables (the
// table engine). Internal.
import { inject } from "vue";

import { LoadMore } from "../LoadMore";
import { Paginator } from "../Paginator";

import { engineKey } from "./use-table";

const props = defineProps<{
  /** What the paginator counts, when not the table's records. */
  itemsLabel?: string;
}>();

const engine = inject(engineKey);
if (!engine) throw new Error("TableFooter is internal to the tables");
</script>

<template>
  <footer
    v-if="!engine.skeleton && engine.total > 0 && engine.props.paging !== 'none'"
    class="data-table-footer"
  >
    <LoadMore
      v-if="engine.appending"
      :shown="engine.visible.length"
      :total="engine.total"
      :loading="!!engine.props.loading && !!engine.visible.length"
      @load="engine.loadMore()"
    />
    <Paginator
      v-else
      :page="engine.page"
      :rows="engine.perPage"
      :total="engine.total"
      :rows-options="engine.props.rowsOptions"
      :items-label="props.itemsLabel"
      @update:page="(page) => engine?.goTo(page)"
      @update:rows="(rows) => engine?.setRows(rows)"
    />
  </footer>
</template>

<style scoped lang="scss" src="./TableFooter.scss"></style>
