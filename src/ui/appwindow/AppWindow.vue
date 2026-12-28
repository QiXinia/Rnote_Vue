<script setup lang="ts">
import { useAppStore } from '../../stores/app'
import MainHeader from '../mainheader/MainHeader.vue'
import TabBar from '../tabbar/TabBar.vue'
import PenSidebar from '../penssidebar/PenSidebar.vue'
import PenSwitcher from '../penssidebar/PenSwitcher.vue'
import ColorToolbar from '../colorpicker/ColorToolbar.vue'
import CanvasView from '../canvas/CanvasView.vue'
import SideBar from '../sidebar/SideBar.vue'

const store = useAppStore()
</script>

<template>
  <div class="app-window">
    <MainHeader />
    <TabBar />
    <div class="app-body" :class="{ 'focus-mode': store.focusMode }">
      <CanvasView />
      <template v-if="!store.focusMode">
        <Transition name="float-color" appear>
          <ColorToolbar class="floating-color" />
        </Transition>
        <Transition name="float-workspace">
          <SideBar v-if="store.workspaceOpen" class="floating-workspace" />
        </Transition>
        <Transition name="float-tools" appear>
          <PenSidebar v-if="store.sidebarOpen" class="floating-tools" />
        </Transition>
        <Transition name="float-switcher" appear>
          <PenSwitcher class="floating-switcher" />
        </Transition>
      </template>
    </div>
  </div>
</template>

<style scoped>
.app-body {
  position: relative;
  overflow: hidden;
}
.floating-color {
  position: absolute;
  top: 14px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 24;
}
.floating-tools {
  position: absolute;
  top: 72px;
  bottom: 72px;
  right: 18px;
  z-index: 25;
  pointer-events: auto;
}
.floating-switcher {
  position: absolute;
  left: 50%;
  bottom: 18px;
  transform: translateX(-50%);
  z-index: 26;
}
.floating-workspace {
  position: absolute;
  inset: 0 auto 0 0;
  z-index: 40;
}
.focus-mode .floating-color,
.focus-mode .floating-tools,
.focus-mode .floating-switcher,
.focus-mode .floating-workspace {
  display: none;
}
.float-color-enter-active,
.float-color-leave-active,
.float-switcher-enter-active,
.float-switcher-leave-active,
.float-tools-enter-active,
.float-tools-leave-active,
.float-workspace-enter-active,
.float-workspace-leave-active {
  transition: opacity 180ms ease, transform 220ms cubic-bezier(0.2, 0.8, 0.2, 1);
}
.float-color-enter-from,
.float-color-leave-to {
  opacity: 0;
  transform: translate(-50%, -8px) scale(0.98);
}
.float-switcher-enter-from,
.float-switcher-leave-to {
  opacity: 0;
  transform: translate(-50%, 10px) scale(0.96);
}
.float-tools-enter-from,
.float-tools-leave-to {
  opacity: 0;
  transform: translateX(12px);
}
.float-workspace-enter-from,
.float-workspace-leave-to {
  opacity: 0;
  transform: translateX(-18px);
}
@media (prefers-reduced-motion: reduce) {
  .float-color-enter-active,
  .float-color-leave-active,
  .float-switcher-enter-active,
  .float-switcher-leave-active,
  .float-tools-enter-active,
  .float-tools-leave-active,
  .float-workspace-enter-active,
  .float-workspace-leave-active {
    transition-duration: 1ms;
  }
}
@media (max-width: 640px) {
  .floating-color {
    top: 8px;
  }
  .floating-tools {
    top: 62px;
    bottom: 76px;
    right: 8px;
  }
  .floating-switcher {
    bottom: 10px;
  }
}
</style>
