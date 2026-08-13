<script setup>
import { computed, ref } from 'vue'
import FieldInput from './FieldInput.vue'

const props = defineProps({
  step: { type: Object, required: true },
  values: { type: Object, required: true }
})
const emit = defineEmits(['update'])

const open = ref(true)

const filled = computed(
  () => props.step.fields.filter((f) => (props.values?.[f.key] || '').trim()).length
)
</script>

<template>
  <section :id="`step-${step.id}`" class="card scroll-mt-4">
    <header
      class="flex cursor-pointer select-none items-center justify-between gap-3 border-b border-base-600 px-4 py-3"
      @click="open = !open"
    >
      <div class="flex items-center gap-3">
        <span class="rounded bg-accent/15 px-2 py-1 text-xs font-bold text-accent">{{ step.id }}</span>
        <div>
          <h3 class="text-sm font-semibold text-slate-100">{{ step.title }}</h3>
          <p class="text-xs text-slate-500">{{ step.desc }}</p>
        </div>
      </div>
      <div class="flex items-center gap-3 text-xs text-slate-500">
        <span>{{ filled }} / {{ step.fields.length }}</span>
        <span class="text-slate-400">{{ open ? '收起' : '展开' }}</span>
      </div>
    </header>

    <div v-show="open" class="grid grid-cols-1 gap-4 p-4 md:grid-cols-2">
      <div v-for="f in step.fields" :key="f.key" :class="f.type === 'textarea' ? 'md:col-span-2' : ''">
        <FieldInput
          :field="f"
          :model-value="values[f.key] || ''"
          @update:model-value="(v) => emit('update', f.key, v)"
        />
      </div>
    </div>
  </section>
</template>
