"use client"

import { useEffect, useRef, useState } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { ALL_CATEGORY_ICON, resolveCategoryIcon } from "@/lib/category-icons"
import { EVENT_CATEGORY_SEEDS } from "@/lib/event-categories"

type Chip = { id: string; name: string; iconSrc?: string | null }

export function EventCategoryChips({
  categories = [],
}: {
  categories?: { slug: string | null; name: string | null; icon_url?: string | null }[]
}) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const current = searchParams.get("category") || "all"
  const [optimistic, setOptimistic] = useState(current)
  const scrollerRef = useRef<HTMLDivElement>(null)
  const drag = useRef({ active: false, moved: false, x: 0, left: 0 })
  const [peek, setPeek] = useState({ left: false, right: false })

  useEffect(() => {
    setOptimistic(current)
  }, [current])

  const chips: Chip[] = [
    { id: "all", name: "All", iconSrc: ALL_CATEGORY_ICON },
    ...EVENT_CATEGORY_SEEDS.map((seed) => {
      const fromDb = categories.find((c) => c.slug === seed.slug)
      return {
        id: seed.slug,
        name: seed.name,
        iconSrc: resolveCategoryIcon({
          slug: seed.slug,
          name: seed.name,
          icon_url: fromDb?.icon_url,
        }),
      }
    }),
  ]

  const go = (id: string) => {
    setOptimistic(id)
    const params = new URLSearchParams(searchParams.toString())
    if (id === "all") params.delete("category")
    else params.set("category", id)
    const q = params.toString()
    router.replace(q ? `/events?${q}` : "/events", { scroll: false })
  }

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
  }, [chips.length])

  const iconBox = "h-11 w-11 md:h-16 md:w-16 xl:h-20 xl:w-20"

  return (
    <div className="relative min-w-0">
      {peek.left ? (
        <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-10 bg-gradient-to-r from-[#F7F7F7] to-transparent" />
      ) : null}
      {peek.right ? (
        <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-10 bg-gradient-to-l from-[#F7F7F7] to-transparent" />
      ) : null}
      <div
        ref={scrollerRef}
        data-lenis-prevent
        className="flex w-full min-w-0 overflow-x-auto flex-nowrap items-end gap-2 md:gap-3 snap-x snap-mandatory cursor-grab active:cursor-grabbing hide-scrollbar py-1.5"
        onPointerDown={(event) => {
          const el = scrollerRef.current
          if (!el || event.pointerType === "touch") return
          drag.current = { active: true, moved: false, x: event.clientX, left: el.scrollLeft }
        }}
        onPointerMove={(event) => {
          const el = scrollerRef.current
          if (!el || !drag.current.active) return
          const dx = event.clientX - drag.current.x
          if (Math.abs(dx) > 6) drag.current.moved = true
          if (drag.current.moved) el.scrollLeft = drag.current.left - dx
        }}
        onPointerUp={() => {
          drag.current.active = false
        }}
        onPointerLeave={() => {
          drag.current.active = false
        }}
      >
        {chips.map((cat) => {
          const on = optimistic === cat.id
          return (
            <button
              key={cat.id}
              type="button"
              aria-current={on ? "true" : undefined}
              onClick={(event) => {
                if (drag.current.moved) {
                  event.preventDefault()
                  drag.current.moved = false
                  return
                }
                go(cat.id)
              }}
              className="group flex flex-col items-center justify-end shrink-0 snap-start min-w-[3.5rem] px-1 cursor-pointer touch-manipulation select-none"
            >
              <span
                className={`flex ${iconBox} items-center justify-center transition-transform duration-200 ease-out group-hover:scale-110 group-active:scale-95 ${
                  on ? "scale-105 md:scale-110" : ""
                }`}
              >
                {cat.iconSrc ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={cat.iconSrc} alt="" width={80} height={80} className="h-full w-full object-contain" />
                ) : null}
              </span>
              <span
                className={`mt-0.5 md:mt-1 max-w-[4.5rem] md:max-w-[5.25rem] truncate text-[11px] md:text-sm leading-tight ${
                  on ? "font-bold text-zinc-900" : "font-medium text-zinc-500"
                }`}
              >
                {cat.name}
              </span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
