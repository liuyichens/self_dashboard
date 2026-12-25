/** Smooth-scroll the page to a section anchored by id. */
export function scrollToSection(id: string): void {
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

/** Smooth-scroll back to the very top of the page. */
export function scrollToTop(): void {
  window.scrollTo({ top: 0, behavior: 'smooth' })
}
