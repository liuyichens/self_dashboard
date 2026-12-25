<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { useNews } from '../../composables/useNews'
import { scrollToTop } from '../../utils/dom'

const { readerOpen } = useNews()
const showBackTop = ref(false)

function onScroll(): void {
  showBackTop.value = window.scrollY > 480
}

onMounted(() => {
  window.addEventListener('scroll', onScroll, { passive: true })
  onScroll()
})
onBeforeUnmount(() => {
  window.removeEventListener('scroll', onScroll)
})
</script>

<template>
  <Transition name="backtop">
    <button
      v-if="showBackTop && !readerOpen"
      class="back-top"
      type="button"
      aria-label="返回顶部"
      title="返回顶部"
      @click="scrollToTop"
    >
      <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.9" aria-hidden="true">
        <path d="M12 19V6M6 11.5 12 5.5l6 6" stroke-linecap="round" stroke-linejoin="round" />
      </svg>
      <span>顶部</span>
    </button>
  </Transition>
</template>

<style scoped>
/* Back to top */
.back-top {
  position: fixed;
  right: 26px;
  bottom: 26px;
  z-index: 60;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 40px;
  padding: 0 16px 0 12px;
  border: 1px solid #e2d9cc;
  border-radius: 999px;
  background: rgba(255, 253, 249, 0.94);
  color: #4f5a55;
  font-size: 13px;
  font-weight: 500;
  line-height: 1;
  box-shadow: 0 6px 18px rgba(55, 42, 20, 0.1);
  backdrop-filter: blur(8px);
  transition: background 160ms ease, color 160ms ease, border-color 160ms ease, box-shadow 160ms ease, transform 160ms ease;
}
.back-top:hover {
  background: #fffdf9;
  border-color: #cfc2af;
  color: #2f5f4f;
  transform: translateY(-2px);
  box-shadow: 0 10px 22px rgba(55, 42, 20, 0.14);
}
.back-top:active {
  transform: translateY(0);
}
.back-top:focus-visible {
  outline: 2px solid #a9c8ba;
  outline-offset: 2px;
}
.backtop-enter-active,
.backtop-leave-active {
  transition: opacity 180ms ease, transform 180ms ease;
}
.backtop-enter-from,
.backtop-leave-to {
  opacity: 0;
  transform: translateY(8px);
}
@media (max-width: 720px) {
  .back-top {
    right: 16px;
    bottom: 16px;
    height: 44px;
    padding: 0 14px 0 11px;
  }
}
</style>
