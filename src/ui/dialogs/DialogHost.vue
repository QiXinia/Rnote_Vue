<script setup lang="ts">
import { defineAsyncComponent } from 'vue'
import { useAppStore } from '../../stores/app'

// Keep rarely used dialogs out of the initial UI chunk. They are loaded only
// when the matching action is opened.
const ExportDialog = defineAsyncComponent(() => import('./ExportDialog.vue'))
const ImportDialog = defineAsyncComponent(() => import('./ImportDialog.vue'))
const DocumentSettingsDialog = defineAsyncComponent(() => import('./DocumentSettingsDialog.vue'))
const AboutDialog = defineAsyncComponent(() => import('./AboutDialog.vue'))
const ShortcutsDialog = defineAsyncComponent(() => import('./ShortcutsDialog.vue'))
const ConfirmDialog = defineAsyncComponent(() => import('./ConfirmDialog.vue'))
const CloseTabDialog = defineAsyncComponent(() => import('./CloseTabDialog.vue'))

const store = useAppStore()
</script>

<template>
  <ExportDialog v-if="store.dialog === 'export'" />
  <ImportDialog v-else-if="store.dialog === 'import'" />
  <DocumentSettingsDialog v-else-if="store.dialog === 'document-settings'" />
  <AboutDialog v-else-if="store.dialog === 'about'" />
  <ShortcutsDialog v-else-if="store.dialog === 'shortcuts'" />
  <ConfirmDialog
    v-else-if="store.dialog === 'confirm-clear' || store.dialog === 'confirm-new'"
    :kind="store.dialog"
  />
  <CloseTabDialog v-if="store.closingTabId !== null" />
</template>
