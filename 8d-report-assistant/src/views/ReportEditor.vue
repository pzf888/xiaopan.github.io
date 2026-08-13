<script setup>
import { computed } from 'vue'
import FieldInput from '../components/FieldInput.vue'
import StepSection from '../components/StepSection.vue'
import { META_FIELDS, STEPS, completion } from '../lib/schema'

const props = defineProps({
  report: { type: Object, required: true }
})
const emit = defineEmits(['change'])

const percent = computed(() => completion(props.report))

function setMeta(key, value) {
  props.report.meta[key] = value
  emit('change')
}

function setStep(stepId, key, value) {
  props.report.steps[stepId][key] = value
  emit('change')
}

function setTitle(e) {
  props.report.title = e.target.value
  emit('change')
}

function scrollTo(id) {
  document.getElementById(`step-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}
</script>

<template>
  <div class="mx-auto max-w-5xl space-y-4 p-5">
    <div class="card p-4">
      <label class="block">
        <span class="mb-1.5 block text-xs font-medium text-slate-400">报告标题</span>
        <input class="field-input text-base font-semibold" :value="report.title" @input="setTitle" />
      </label>

      <div class="mt-3 flex items-center gap-3">
        <div class="h-1.5 flex-1 overflow-hidden rounded bg-base-600">
          <div class="h-full bg-accent transition-all" :style="{ width: percent + '%' }" />
        </div>
        <span class="text-xs text-slate-400">完成度 {{ percent }}%</span>
      </div>

      <div class="mt-4 flex flex-wrap gap-2">
        <button v-for="s in STEPS" :key="s.id" class="btn-ghost px-2 py-1 text-xs" @click="scrollTo(s.id)">
          {{ s.id }}
        </button>
      </div>
    </div>

    <section class="card">
      <header class="border-b border-base-600 px-4 py-3">
        <h3 class="text-sm font-semibold">基本信息</h3>
        <p class="text-xs text-slate-500">报告的通用抬头信息</p>
      </header>
      <div class="grid grid-cols-1 gap-4 p-4 md:grid-cols-2">
        <FieldInput
          v-for="f in META_FIELDS"
          :key="f.key"
          :field="f"
          :model-value="report.meta[f.key] || ''"
          @update:model-value="(v) => setMeta(f.key, v)"
        />
      </div>
    </section>

    <StepSection
      v-for="s in STEPS"
      :key="s.id"
      :step="s"
      :values="report.steps[s.id]"
      @update="(key, v) => setStep(s.id, key, v)"
    />

    <p class="pb-6 text-center text-xs text-slate-600">— 8D 报告结束 —</p>
  </div>
</template>
