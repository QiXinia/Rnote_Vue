<script setup lang="ts">
// Custom check button, porting GTK4's GtkCheckButton box + check mark.
// Replaces native <input type="checkbox"> for non-switch boolean options.
import RnoteIcon from '../icons/RnoteIcon.vue'
const props = withDefaults(
  defineProps<{ modelValue: boolean; disabled?: boolean; ariaLabel?: string }>(),
  { disabled: false }
)
const emit = defineEmits<{
  (e: 'update:modelValue', v: boolean): void
  (e: 'change', v: boolean): void
}>()
function toggle() {
  if (props.disabled) return
  const v = !props.modelValue
  emit('update:modelValue', v)
  emit('change', v)
}
</script>

<template>
  <button
    type="button"
    class="rn-checkbox"
    :class="{ checked: modelValue }"
    role="checkbox"
    :aria-checked="modelValue"
    :aria-label="ariaLabel"
    :disabled="disabled"
    @click="toggle"
  >
    <RnoteIcon v-if="modelValue" name="check" class="tick" />
  </button>
</template>

<style scoped>
.rn-checkbox {
  position: relative;
  display: inline-grid;
  place-items: center;
  box-sizing: border-box;
  width: 16px;
  height: 16px;
  padding: 0;
  border-radius: 4px;
  border: 1px solid color-mix(in srgb, var(--fg) 38%, transparent);
  background: var(--input-bg);
  color: #fff;
  cursor: pointer;
  flex: 0 0 auto;
  transition: background-color 120ms ease, border-color 120ms ease, box-shadow 120ms ease;
  outline: none;
}
.rn-checkbox.checked {
  background: var(--accent);
  border-color: var(--accent);
}
.rn-checkbox:hover:not(:disabled) {
  border-color: color-mix(in srgb, var(--accent) 72%, var(--border));
}
.rn-checkbox .tick {
  width: 12px;
  height: 12px;
  color: #fff;
  pointer-events: none;
}
.rn-checkbox .tick :deep(svg) {
  stroke-width: 2.4;
}
.rn-checkbox:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
}
.rn-checkbox:disabled {
  opacity: 0.5;
  cursor: default;
}
</style>
