<script setup>
const props = defineProps({
  field: { type: Object, required: true },
  modelValue: { type: String, default: '' }
})
const emit = defineEmits(['update:modelValue'])

function onInput(e) {
  emit('update:modelValue', e.target.value)
}
</script>

<template>
  <label class="block">
    <span class="mb-1.5 block text-xs font-medium text-slate-400">{{ field.label }}</span>

    <textarea
      v-if="field.type === 'textarea'"
      class="field-input min-h-[96px] resize-y leading-relaxed"
      :placeholder="field.placeholder || '请输入'"
      :value="modelValue"
      @input="onInput"
    />

    <input
      v-else-if="field.type === 'date'"
      type="date"
      class="field-input"
      :value="modelValue"
      @input="onInput"
    />

    <input
      v-else
      type="text"
      class="field-input"
      :placeholder="field.placeholder || '请输入'"
      :value="modelValue"
      @input="onInput"
    />
  </label>
</template>
