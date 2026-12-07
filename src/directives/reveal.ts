import type { Directive } from 'vue'

let observer: IntersectionObserver | null = null

function getObserver(): IntersectionObserver | null {
  if (typeof window === 'undefined' || typeof IntersectionObserver === 'undefined') return null
  if (!observer) {
    observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return
          entry.target.classList.add('is-visible')
          observer?.unobserve(entry.target)
        })
      },
      { threshold: 0.12, rootMargin: '0px 0px -8% 0px' },
    )
  }
  return observer
}

export const reveal: Directive<HTMLElement> = {
  mounted(element) {
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    element.classList.add('reveal')
    if (reduced) {
      element.classList.add('is-visible')
      return
    }
    const activeObserver = getObserver()
    if (!activeObserver) {
      element.classList.add('is-visible')
      return
    }
    activeObserver.observe(element)
  },
  unmounted(element) {
    observer?.unobserve(element)
  },
}
