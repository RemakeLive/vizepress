<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'

const visible = ref(false)

function onScroll() {
  visible.value = window.scrollY > 480
}

function toTop() {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' })
  // This control hides at the top, so return focus to the main content.
  const content = document.getElementById('VPContent')
  if (content && !content.hasAttribute('tabindex')) {
    content.setAttribute('tabindex', '-1')
  }
  content?.focus({ preventScroll: true })
}

onMounted(() => {
  onScroll()
  window.addEventListener('scroll', onScroll, { passive: true })
})

onBeforeUnmount(() => {
  window.removeEventListener('scroll', onScroll)
})
</script>

<template>
  <Transition name="BackToTop">
    <button
      v-show="visible"
      type="button"
      class="BackToTop"
      aria-label="Back to top"
      @click="toTop"
    >
      <svg
        class="BackToTop-icon"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
      >
        <path d="M12 19V5" />
        <path d="m5 12 7-7 7 7" />
      </svg>
    </button>
  </Transition>
</template>

<style scoped>
.BackToTop {
  position: fixed;
  right: 1.25rem;
  bottom: 1.25rem;
  z-index: 20;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 2.75rem;
  height: 2.75rem;
  border: 1px solid var(--vp-landing-border-strong);
  border-radius: 999px;
  background-color: var(--vp-landing-surface-raised);
  color: var(--vp-landing-accent-text);
  box-shadow: var(--vp-landing-shadow);
  cursor: pointer;
  transition:
    border-color 0.18s,
    background-color 0.18s,
    color 0.18s;
}

.BackToTop:hover {
  border-color: var(--vp-landing-accent-border);
  background-color: var(--vp-landing-accent-soft);
}

.BackToTop:focus-visible {
  outline: 2px solid var(--vp-landing-focus);
  outline-offset: 2px;
}

.BackToTop-icon {
  width: 1.15rem;
  height: 1.15rem;
}

.BackToTop-enter-active,
.BackToTop-leave-active {
  transition:
    opacity 0.2s,
    transform 0.2s;
}

.BackToTop-enter-from,
.BackToTop-leave-to {
  opacity: 0;
  transform: translateY(0.5rem);
}

@media (prefers-reduced-motion: reduce) {
  .BackToTop,
  .BackToTop-enter-active,
  .BackToTop-leave-active {
    transition: none;
  }
}
</style>
