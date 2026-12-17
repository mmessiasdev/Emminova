import { useEffect } from 'react'

export function useScrollAnimation(enabled: boolean) {
  useEffect(() => {
    const targets = document.querySelectorAll('[data-scroll-animate]')
    if (!enabled) {
      targets.forEach((el) => el.classList.add('in-view'))
      return undefined
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('in-view')
          }
        })
      },
      {
        threshold: 0.1,
        rootMargin: '0px 0px -100px 0px',
      }
    )

    // Observe all scroll-animated elements
    targets.forEach((el) => {
      observer.observe(el)
    })

    return () => observer.disconnect()
  }, [enabled])
}
