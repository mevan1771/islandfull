"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import { addDays, format, isSameMonth, isSaturday, isSunday, isToday, isTomorrow, startOfToday } from "date-fns"
import { parseEventDateIso } from "@/lib/events"
import { useEventBrowseStore } from "@/store/useEventBrowseStore"
import { useTripSearchStore } from "@/store/useTripSearchStore"
import type { EventRow } from "@/lib/events-feed"

const RANGE_DAYS = 56

function isoOf(date: Date) {
  return format(date, "yyyy-MM-dd")
}

export function EventTimeline({ events }: { events: EventRow[] }) {
  const day = useEventBrowseStore((s) => s.date)
  const weekend = useEventBrowseStore((s) => s.weekend)
  const setDate = useEventBrowseStore((s) => s.setDate)
  const setWeekend = useEventBrowseStore((s) => s.setWeekend)
  const clearWhen = useEventBrowseStore((s) => s.clearWhen)
  const setTripDate = useTripSearchStore((s) => s.setDate)
  const scrollerRef = useRef<HTMLDivElement>(null)
  const selectedRef = useRef<HTMLButtonElement>(null)
  const drag = useRef({ active: false, moved: false, x: 0, left: 0 })
  const [peek, setPeek] = useState({ left: false, right: false })

  const counts = useMemo(() => {
    const map = new Map<string, number>()
    for (const event of events) {
      const iso = parseEventDateIso(event.duration)
      if (!iso) continue
      map.set(iso, (map.get(iso) || 0) + 1)
    }
    return map
  }, [events])

  const days = useMemo(() => {
    const start = startOfToday()
    return Array.from({ length: RANGE_DAYS }, (_, i) => addDays(start, i))
  }, [])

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
  }, [])

  useEffect(() => {
    selectedRef.current?.scrollIntoView({ inline: "center", block: "nearest", behavior: "smooth" })
  }, [day, weekend])

  const allActive = !day && !weekend
  const firstWeekendIso = days.find((d) => isSaturday(d) || isSunday(d))
  const firstWeekendKey = firstWeekendIso ? isoOf(firstWeekendIso) : ""

  return (
    <div className="relative min-w-0">
      <div className="flex items-center justify-between gap-3 mb-0.5 md:mb-1">
        <p className="text-[10px] md:text-xs font-extrabold uppercase text-gray-800 tracking-wider">When</p>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setWeekend(true)
              setTripDate("")
            }}
            className={`h-6 md:h-8 px-2.5 md:px-3 rounded-full text-[11px] md:text-xs font-semibold border ${
              weekend && !day ? "bg-zinc-900 text-white border-zinc-900" : "bg-white text-zinc-600 border-[#EBEBEB]"
            }`}
          >
            This weekend
          </button>
          {!allActive ? (
            <button
              type="button"
              onClick={() => {
                clearWhen()
                setTripDate("")
              }}
              className="text-[11px] md:text-xs font-semibold text-zinc-500 hover:text-zinc-900"
            >
              Clear
            </button>
          ) : null}
        </div>
      </div>

      {peek.left ? (
        <div className="pointer-events-none absolute inset-y-6 md:inset-y-8 left-0 z-10 w-8 md:w-10 bg-gradient-to-r from-white to-transparent" />
      ) : null}
      {peek.right ? (
        <div className="pointer-events-none absolute inset-y-6 md:inset-y-8 right-0 z-10 w-8 md:w-10 bg-gradient-to-l from-white to-transparent" />
      ) : null}

      <div
        ref={scrollerRef}
        data-lenis-prevent
        className="relative flex w-full min-w-0 overflow-x-auto flex-nowrap items-end md:items-stretch gap-0 hide-scrollbar cursor-grab active:cursor-grabbing py-0.5 md:py-1"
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
        <div className="pointer-events-none absolute left-8 right-8 top-[2.15rem] md:top-[2.55rem] h-px bg-[#EBEBEB]" />
        {days.map((date, index) => {
          const iso = isoOf(date)
          const count = counts.get(iso) || 0
          const sat = isSaturday(date)
          const sun = isSunday(date)
          const weekendHit = weekend && !day && (sat || sun)
          const active = day === iso || weekendHit
          const label = isToday(date) ? "Today" : isTomorrow(date) ? "Tmrw" : format(date, "EEE")
          const showMonth = index === 0 || !isSameMonth(date, days[index - 1])
          return (
            <button
              key={iso}
              ref={day === iso || (weekendHit && iso === firstWeekendKey) ? selectedRef : undefined}
              type="button"
              onClick={(event) => {
                if (drag.current.moved) {
                  event.preventDefault()
                  drag.current.moved = false
                  return
                }
                if (day === iso) {
                  clearWhen()
                  setTripDate("")
                } else {
                  setDate(iso)
                  setTripDate(iso)
                }
              }}
              className="relative z-[1] shrink-0 w-[2.45rem] md:w-[3.4rem] flex flex-col items-center gap-0 md:gap-1 py-0 md:py-0.5 touch-manipulation select-none"
            >
              <span
                className={`hidden md:block h-3 text-[9px] font-bold uppercase tracking-wide ${
                  showMonth ? "text-zinc-400" : "text-transparent"
                }`}
              >
                {format(date, "MMM")}
              </span>
              <span
                className={`text-[9px] md:text-[10px] font-semibold leading-none ${
                  active || isToday(date) || isTomorrow(date) ? "text-rose-500" : sat || sun ? "text-zinc-700" : "text-zinc-400"
                }`}
              >
                {label}
              </span>
              <span
                className={`mt-1 flex h-7 w-7 md:h-9 md:w-9 items-center justify-center rounded-full text-[13px] md:text-sm font-bold transition ${
                  active
                    ? "bg-zinc-900 text-white"
                    : count
                    ? "bg-white text-zinc-900 ring-1 ring-[#EBEBEB]"
                    : "text-zinc-500 hover:bg-zinc-50"
                }`}
              >
                {format(date, "d")}
              </span>
              <span className={`mt-0.5 h-1 w-1 md:h-1.5 md:w-1.5 rounded-full ${count ? "bg-rose-500" : "bg-transparent"}`} />
            </button>
          )
        })}
      </div>
    </div>
  )
}
