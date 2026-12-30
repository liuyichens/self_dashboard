import { ref } from 'vue'

const paletteOpen = ref(false)

export function useCommandPalette() {
  function openPalette(): void {
    paletteOpen.value = true
  }
  function closePalette(): void {
    paletteOpen.value = false
  }
  function togglePalette(): void {
    paletteOpen.value = !paletteOpen.value
  }
  return {
    paletteOpen,
    openPalette,
    closePalette,
    togglePalette,
  }
}
