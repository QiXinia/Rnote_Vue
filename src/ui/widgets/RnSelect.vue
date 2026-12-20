<script setup lang="ts">
// Custom drop-down, porting libadwaita's AdwComboRow: a trigger showing the
// current value and a popover list of options. Replaces native <select>.
import { ref, nextTick, onMounted, onBeforeUnmount, watch, useAttrs } from 'vue'
import RnoteIcon from '../icons/RnoteIcon.vue'

defineOptions({ inheritAttrs: false })
const attrs = useAttrs()

export interface RnSelectOption {
  value: string | number
  label: string
  icon?: string
}
const props = withDefaults(
  defineProps<{
    modelValue: string | number
    options: RnSelectOption[]
    placeholder?: string
    disabled?: boolean
    width?: number
  }>(),
  { disabled: false, width: 220 }
)
const emit = defineEmits<{
  (e: 'update:modelValue', v: string | number): void
  (e: 'change', v: string | number): void
}>()

const open = ref(false)
const triggerEl = ref<HTMLElement | null>(null)
const panelEl = ref<HTMLElement | null>(null)
const popStyle = ref<Record<string, string>>({})

const selected = ref<RnSelectOption | undefined>(undefined)
const activeIndex = ref(0)
function syncSelected() {
  selected.value = props.options.find((o) => o.value === props.modelValue)
}
syncSelected()
watch(() => props.modelValue, syncSelected)
watch(() => props.options, syncSelected, { deep: false })

const CloseName = 'rnote:close-popovers'
function closeFromEvent(e: Event) {
  // Ignore a close request that originates inside our own panel (e.g. a nested
  // control opening inside us must not close us).
  const src = (e as CustomEvent).detail as HTMLElement | undefined
  if (src && panelEl.value && panelEl.value.contains(src)) return
  open.value = false
}
function onDocKey(e: KeyboardEvent) {
  // libadwaita popovers dismiss on Escape. Use capture + stopPropagation so an
  // open combo closes first without also dismissing a parent Popover.
  if (e.key === 'Escape' && open.value) {
    open.value = false
    e.stopPropagation()
  }
}
function onResize() {
  void positionPanel()
}
onMounted(() => {
  window.addEventListener(CloseName, closeFromEvent)
  window.addEventListener('keydown', onDocKey, true)
  window.addEventListener('resize', onResize)
  syncSelected()
})
onBeforeUnmount(() => {
  window.removeEventListener(CloseName, closeFromEvent)
  window.removeEventListener('keydown', onDocKey, true)
  window.removeEventListener('resize', onResize)
})

async function positionPanel() {
  const trigger = triggerEl.value
  const panel = panelEl.value
  if (!trigger || !panel || !open.value) return
  const r = trigger.getBoundingClientRect()
  const pw = Math.min(props.width, window.innerWidth - 16)
  const ph = panel.offsetHeight
  const gap = 4
  const below = window.innerHeight - r.bottom - 8
  const above = r.top - 8
  const openBelow = ph + gap <= below || below >= above
  const top = openBelow
    ? Math.min(r.bottom + gap, window.innerHeight - ph - 8)
    : Math.max(8, r.top - ph - gap)
  const left = Math.max(8, Math.min(r.left, window.innerWidth - pw - 8))
  popStyle.value = { left: `${left}px`, top: `${top}px`, width: `${pw}px` }
}

async function toggle() {
  if (props.disabled) return
  if (!open.value) {
    window.dispatchEvent(new CustomEvent(CloseName, { detail: triggerEl.value }))
    syncSelected()
    const idx = props.options.findIndex((o) => o.value === props.modelValue)
    activeIndex.value = idx >= 0 ? idx : 0
    const pw = Math.min(props.width, window.innerWidth - 16)
    popStyle.value = { left: '8px', top: '8px', width: `${pw}px` }
    open.value = true
    await nextTick()
    await positionPanel()
  } else {
    open.value = false
  }
}
function choose(o: RnSelectOption) {
  emit('update:modelValue', o.value)
  emit('change', o.value)
  selected.value = o
  open.value = false
}
function scrollActive() {
  void nextTick(() => {
    panelEl.value?.querySelectorAll<HTMLElement>('.rn-option')[activeIndex.value]?.scrollIntoView({ block: 'nearest' })
  })
}
function onKey(e: KeyboardEvent) {
  const n = props.options.length
  if (!open.value) {
    if (e.key === ' ' || e.key === 'Enter' || e.key === 'ArrowDown') {
      e.preventDefault()
      void toggle()
    }
    return
  }
  // Open combo: arrow keys move the highlighted row, Enter/Space picks it
  // (mirrors libadwaita AdwComboRow popover navigation).
  if (!n) return
  if (e.key === 'ArrowDown') {
    e.preventDefault(); activeIndex.value = (activeIndex.value + 1) % n; scrollActive()
  } else if (e.key === 'ArrowUp') {
    e.preventDefault(); activeIndex.value = (activeIndex.value - 1 + n) % n; scrollActive()
  } else if (e.key === 'Home') {
    e.preventDefault(); activeIndex.value = 0; scrollActive()
  } else if (e.key === 'End') {
    e.preventDefault(); activeIndex.value = n - 1; scrollActive()
  } else if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault()
    const o = props.options[activeIndex.value]
    if (o) choose(o)
  }
}
defineExpose({ close: () => (open.value = false) })
</script>

<template>
  <button
    ref="triggerEl"
    v-bind="attrs"
    type="button"
    class="rn-select"
    :class="{ open, disabled }"
    :style="{ width: width + 'px' }"
    :aria-expanded="open"
    aria-haspopup="listbox"
    :disabled="disabled"
    @click.stop="toggle"
    @keydown="onKey"
  >
    <RnoteIcon v-if="selected?.icon" :name="selected.icon" class="sel-icon" />
    <span class="sel-label" :class="{ ph: !selected }">{{
      selected ? selected.label : (placeholder ?? '—')
    }}</span>
    <RnoteIcon name="chevron-down" class="sel-chevron" />
  </button>
  <Teleport to="body">
    <Transition name="select-backdrop">
      <div v-if="open" class="popover-backdrop" @click.stop="open = false" @contextmenu.prevent="open = false"></div>
    </Transition>
    <Transition name="select-pop">
      <div v-if="open" ref="panelEl" class="rn-select-pop" :style="popStyle" role="listbox" @click.stop>
        <button
          v-for="(o, i) in options"
          :key="String(o.value)"
          type="button"
          class="rn-option"
          :data-value="String(o.value)"
          :class="{ active: o.value === modelValue, keyhover: open && i === activeIndex }"
          role="option"
          :aria-selected="o.value === modelValue"
          @click="choose(o)"
          @mousemove="activeIndex = i"
        >
          <RnoteIcon v-if="o.icon" :name="o.icon" class="opt-icon" />
          <span class="opt-label">{{ o.label }}</span>
          <RnoteIcon v-if="o.value === modelValue" name="check" class="opt-check" />
        </button>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.rn-select {
  box-sizing: border-box;
  display: inline-flex;
  align-items: center;
  gap: 7px;
  height: 34px;
  padding: 0 9px;
  border: 1px solid var(--border);
  border-radius: 8px;
  background: var(--input-bg);
  color: var(--fg);
  cursor: pointer;
  font-size: 13px;
  transition: border-color 0.14s ease, background 0.14s ease;
}
.rn-select:hover {
  border-color: color-mix(in srgb, var(--accent) 60%, var(--border));
}
.rn-select.open {
  border-color: var(--accent);
}
.rn-select .sel-label {
  flex: 1;
  text-align: left;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.rn-select .sel-label.ph {
  color: var(--fg-faint);
}
.rn-select .sel-chevron {
  width: 16px;
  height: 16px;
  color: var(--fg-muted);
  transition: transform 0.16s ease;
}
.rn-select.open .sel-chevron {
  transform: rotate(180deg);
}
.rn-select .sel-icon {
  width: 17px;
  height: 17px;
}
.rn-select:disabled {
  opacity: 0.5;
  cursor: default;
}
.rn-select:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: -1px;
}
.rn-select-pop {
  position: fixed;
  z-index: 130;
  box-sizing: border-box;
  max-width: calc(100vw - 16px);
  max-height: min(60vh, calc(100vh - 16px));
  overflow-x: hidden;
  overflow-y: auto;
  overscroll-behavior: contain;
  background: var(--popover-bg);
  border: 1px solid var(--border);
  border-radius: 10px;
  box-shadow: var(--shadow-pop);
  padding: 4px;
}
.select-pop-enter-active,
.select-pop-leave-active {
  transition: opacity 120ms ease, transform 140ms cubic-bezier(0.2, 0.8, 0.2, 1);
  transform-origin: top left;
}
.select-pop-enter-from,
.select-pop-leave-to {
  opacity: 0;
  transform: translateY(-4px) scale(0.98);
}
.select-backdrop-enter-active,
.select-backdrop-leave-active {
  transition: opacity 120ms ease;
}
.select-backdrop-enter-from,
.select-backdrop-leave-to {
  opacity: 0;
}
.rn-option {
  display: flex;
  align-items: center;
  gap: 9px;
  box-sizing: border-box;
  min-height: 32px;
  width: 100%;
  padding: 6px 8px;
  border: none;
  background: transparent;
  border-radius: 7px;
  color: var(--fg);
  font-size: 13px;
  cursor: pointer;
  text-align: left;
}
.rn-option:hover,
.rn-option.keyhover {
  background: color-mix(in srgb, currentColor 8%, transparent);
}
.rn-option:active {
  background: color-mix(in srgb, currentColor 15%, transparent);
}
.rn-option .opt-label {
  flex: 1;
}
.rn-option .opt-icon {
  width: 17px;
  height: 17px;
}
.rn-option .opt-check {
  width: 16px;
  height: 16px;
  color: var(--accent);
}
</style>
