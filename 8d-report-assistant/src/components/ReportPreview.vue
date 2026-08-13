<script setup>
import { META_FIELDS, STEPS } from '../lib/schema'

defineProps({
  report: { type: Object, required: true }
})

const val = (v) => (v && String(v).trim() ? v : '—')
</script>

<template>
  <!-- 白底 A4 版式，同时用于 PDF 导出的截图源 -->
  <div class="mx-auto w-[794px] bg-white p-10 text-[13px] leading-6 text-neutral-900">
    <h1 class="mb-1 text-center text-2xl font-bold">{{ report.title || '8D 报告' }}</h1>
    <p class="mb-6 text-center text-xs text-neutral-500">8D Problem Solving Report</p>

    <table class="mb-6 w-full border-collapse">
      <tbody>
        <tr v-for="f in META_FIELDS" :key="f.key">
          <td class="w-32 border border-neutral-300 bg-neutral-100 px-2 py-1.5 font-semibold">{{ f.label }}</td>
          <td class="border border-neutral-300 px-2 py-1.5">{{ val(report.meta?.[f.key]) }}</td>
        </tr>
      </tbody>
    </table>

    <section v-for="s in STEPS" :key="s.id" class="mb-5">
      <h2 class="mb-2 border-l-4 border-neutral-800 pl-2 text-base font-bold">{{ s.title }}</h2>
      <table class="w-full border-collapse">
        <tbody>
          <tr v-for="f in s.fields" :key="f.key">
            <td class="w-32 border border-neutral-300 bg-neutral-100 px-2 py-1.5 align-top font-semibold">
              {{ f.label }}
            </td>
            <td class="whitespace-pre-wrap border border-neutral-300 px-2 py-1.5 align-top">
              {{ val(report.steps?.[s.id]?.[f.key]) }}
            </td>
          </tr>
        </tbody>
      </table>
    </section>
  </div>
</template>
