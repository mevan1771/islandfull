"use client"

import { useEffect, type ReactNode } from "react"

function isInsideOwnScroller(target: EventTarget | null) {
  if (!(target instanceof Element)) return false
  return Boolean(
    target.closest("[data-lenis-prevent], .overflow-x-auto, .overflow-y-auto")
  )
}

function isDiscreteMouseWheel(event: WheelEvent) {
  if (event.ctrlKey || event.deltaX) return false
  if (event.deltaMode === WheelEvent.DOM_DELTA_LINE || event.deltaMode === WheelEvent.DOM_DELTA_PAGE) {
    return true
  }
  return Math.abs(event.deltaY) >= 80 && event.deltaY % 1 === 0
}

/** Native scrolling, with a lighter mouse-wheel step on desktop. */
export function SmoothScrollProvider({ children }: { children: ReactNode }) {
  useEffect(() => {
    const desktop = window.matchMedia("(pointer: fine) and (min-width: 768px)")

    const onWheel = (event: WheelEvent) => {
      if (!desktop.matches || event.defaultPrevented) return
      if (!isDiscreteMouseWheel(event) || isInsideOwnScroller(event.target)) return

      const distance =
        event.deltaMode === WheelEvent.DOM_DELTA_PAGE
          ? event.deltaY * window.innerHeight * 0.45
          : event.deltaMode === WheelEvent.DOM_DELTA_LINE
            ? event.deltaY * 18
            : event.deltaY * 0.42

      event.preventDefault()
      window.scrollBy({ top: distance, left: 0, behavior: "instant" })
    }

    window.addEventListener("wheel", onWheel, { passive: false })
    return () => window.removeEventListener("wheel", onWheel)
  }, [])

  return <>{children}</>
}
