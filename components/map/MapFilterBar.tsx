"use client"

import { useEffect, useRef, useState } from "react"
import { Compass, Heart, ArrowLeft } from "lucide-react"
import { HOTELS_PUBLIC } from "@/lib/feature-flags"

interface MapFilterBarProps {
  activeCategory: string
  onCategoryChange: (cat: string) => void
  isTourSelected?: boolean
  dynamicCategories?: any[]
  currentVertical: string
  onVerticalChange: (v: string) => void
  lockVertical?: boolean
}

export function MapFilterBar({
  activeCategory,
  onCategoryChange,
  isTourSelected,
  dynamicCategories = [],
  currentVertical,
  onVerticalChange,
  lockVertical = false,
}: MapFilterBarProps) {
  const CATEGORIES: { id: string; name: string; icon?: any; isVertical?: boolean }[] =
    lockVertical
      ? [
          { id: "all", name: "All", icon: Compass },
          { id: "saved", name: "", icon: Heart },
          ...dynamicCategories.map((c) => ({ id: c.slug, name: c.name })),
        ]
      : currentVertical === "all"
      ? [
          { id: "all", name: "All", icon: Compass },
          { id: "saved", name: "", icon: Heart },
          { id: "tour", name: "Tours", isVertical: true },
          { id: "transport", name: "Transport", isVertical: true },
          ...(HOTELS_PUBLIC ? [{ id: "hotel", name: "Hotels", isVertical: true }] : []),
        ]
      : [
          { id: "back", name: "All", icon: ArrowLeft, isVertical: true },
          ...dynamicCategories.map((c) => ({ id: c.slug, name: c.name })),
        ]

  const scrollerRef = useRef<HTMLDivElement>(null)
  const [peek, setPeek] = useState({ left: false, right: false })

  useEffect(() => {
    const el = scrollerRef.current
    if (!el) return
    const update = () => {
      setPeek({
        left: el.scrollLeft > 6,
        right: el.scrollLeft + el.clientWidth < el.scrollWidth - 6,
      })
    }
    const onWheel = (event: WheelEvent) => {
      if (el.scrollWidth <= el.clientWidth + 4) return
      if (Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return
      el.scrollLeft += event.deltaY
      event.preventDefault()
    }
    update()
    el.addEventListener("wheel", onWheel, { passive: false })
    el.addEventListener("scroll", update, { passive: true })
    const ro = new ResizeObserver(update)
    ro.observe(el)
    return () => {
      el.removeEventListener("wheel", onWheel)
      el.removeEventListener("scroll", update)
      ro.disconnect()
    }
  }, [CATEGORIES.length])

  return (
    <div
      className={`absolute z-40 left-1/2 -translate-x-1/2 w-[min(calc(100%-1.25rem),20.5rem)] bottom-[max(0.75rem,env(safe-area-inset-bottom,0px))] md:bottom-5 transition-all duration-500 ease-out ${
        isTourSelected ? "translate-y-[150%] opacity-0 pointer-events-none" : "translate-y-0 opacity-100 pointer-events-auto"
      }`}
    >
      <div className="relative overflow-hidden rounded-full bg-white/95 backdrop-blur-md shadow-lg p-1">
        {peek.left ? (
          <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-8 rounded-l-full bg-gradient-to-r from-white to-transparent" />
        ) : null}
        {peek.right ? (
          <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-8 rounded-r-full bg-gradient-to-l from-white to-transparent" />
        ) : null}
        <div
          ref={scrollerRef}
          data-lenis-prevent
          className="flex w-full items-center gap-0.5 overflow-x-auto overscroll-x-contain snap-x snap-mandatory hide-scrollbar"
        >
          {CATEGORIES.map((cat) => {
            const isActive = !cat.isVertical && activeCategory === cat.id
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => {
                  if (cat.isVertical) {
                    onVerticalChange(cat.id === "back" ? "all" : cat.id)
                  } else {
                    onCategoryChange(cat.id)
                  }
                }}
                className={`flex shrink-0 snap-start items-center justify-center gap-1 rounded-full px-3 py-1.5 text-[13px] font-semibold transition-colors touch-manipulation
                ${
                  isActive
                    ? "bg-zinc-900 text-white shadow-md"
                    : "bg-transparent text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900"
                }`}
              >
                {cat.icon ? (
                  <cat.icon className={`w-4 h-4 ${cat.id === "saved" && isActive ? "text-rose-500 fill-rose-500" : ""}`} />
                ) : null}
                {cat.name ? <span className="whitespace-nowrap">{cat.name}</span> : null}
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}
