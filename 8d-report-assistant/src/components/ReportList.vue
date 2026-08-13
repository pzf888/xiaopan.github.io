<script setup>
import { computed, ref } from 'vue'
import { completion } from '../lib/schema'

const props = defineProps({
  reports: { type: Array, required: true },
  currentId: { type: String, default: '' }
})
const emit = defineEmits(['select', 'create', 'remove'])

const keyword = ref('')

const filtered = computed(() => {
  const k = keyword.value.trim().toLowerCase()
  if (!k) return props.reports
  return props.reports.filter(
    (r) =>
      (r.title || '').toLowerCase().includes(k) ||
      (r.meta?.reportNo || '').toLowerCase().includes(k) ||
      (r.meta?.customer || '').toLowerCase().includes(k)
  )
})

function fmt(iso) {
  if (!iso) return ''
  return new Date(iso).toLocaleString('zh-CN', { hour12: false })
}
</script>

<template>
  <aside class="flex h-full w-72 shrink-0 flex-col border-r border-base-700 bg-base-800">
    <div class="border-b border-base-700 p-3">
      <button class="btn-primary w-full justify-center" @click="emit('create')">+ 新建报告</button>
      <input v-model="keyword" class="field-input mt-3" placeholder="搜索标题 / 编号 / 客户" />
    </div>

    <div class="flex-1 overflow-y-auto p-2">
      <p v-if="filtered.length === 0" class="p-4 text-center text-xs text-slate-500">暂无报告，点击上方新建。</p>

      <div
        v-for="r in filtered"
        :key="r.id"
        class="group mb-2 cursor-pointer rounded-md border px-3 py-2.5 transition"
        :class="
          r.id === currentId
            ? 'border-accent bg-accent/10'
            : 'border-transparent bg-base-700 hover:border-base-500'
        "
        @click="emit('select', r.id)"
      >
        <div class="flex items-start justify-between gap-2">
          <h4 class="truncate text-sm font-medium text-slate-100">{{ r.title || '未命名 8D 报告' }}</h4>
          <button
            class="shrink-0 rounded px-1 text-xs text-slate-500 opacity-0 transition hover:text-red-400 group-hover:opacity-100"
            title="删除报告"
            @click.stop="emit('remove', r.id)"
          >
            删除
          </button>
        </div>
        <p class="mt-0.5 truncate text-xs text-slate-500">
          {{ r.meta?.reportNo || '无编号' }} · {{ r.meta?.customer || '无客户' }}
        </p>
        <div class="mt-2 flex items-center gap-2">
          <div class="h-1 flex-1 overflow-hidden rounded bg-base-600">
            <div class="h-full bg-accent" :style="{ width: completion(r) + '%' }" />
          </div>
          <span class="text-[10px] text-slate-500">{{ completion(r) }}%</span>
        </div>
        <p class="mt-1 text-[10px] text-slate-600">更新于 {{ fmt(r.updatedAt) }}</p>
      </div>
    </div>
  </aside>
</template>
