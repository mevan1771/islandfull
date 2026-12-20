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

  const weekendBtnClass = `h-8 px-3 rounded-full text-xs font-semibold border ${
    weekend && !day ? "bg-zinc-900 text-white border-zinc-900" : "bg-white text-zinc-600 border-[#EBEBEB]"
  }`

  return (
    <div className="relative min-w-0">
      <div className="hidden md:flex items-center justify-between gap-3 mb-1">
        <p className="text-xs font-extrabold uppercase text-gray-800 tracking-wider">When</p>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setWeekend(true)
              setTripDate("")
            }}
            className={weekendBtnClass}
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
              className="text-xs font-semibold text-zinc-500 hover:text-zinc-900"
            >
              Clear
            </button>
          ) : null}
        </div>
      </div>

      {peek.left ? (
        <div className="pointer-events-none absolute inset-y-0 md:inset-y-8 left-0 z-10 w-10 bg-gradient-to-r from-white to-transparent" />
      ) : null}
      {peek.right ? (
        <div className="pointer-events-none absolute inset-y-0 md:inset-y-8 right-0 z-10 w-10 bg-gradient-to-l from-white to-transparent" />
      ) : null}

      <div
        ref={scrollerRef}
        data-lenis-prevent
        className="relative flex w-full min-w-0 overflow-x-auto flex-nowrap items-stretch gap-0 hide-scrollbar cursor-grab active:cursor-grabbing py-1"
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
        <div className="pointer-events-none absolute left-8 right-8 top-[2.55rem] hidden h-px bg-[#EBEBEB] md:block" />
        <button
          type="button"
          onClick={() => {
            setWeekend(true)
            setTripDate("")
          }}
          className={`md:hidden relative z-[1] mr-1 shrink-0 self-center ${weekendBtnClass}`}
        >
          Weekend
        </button>
        {!allActive ? (
          <button
            type="button"
            onClick={() => {
              clearWhen()
              setTripDate("")
            }}
            className="md:hidden relative z-[1] mr-1 shrink-0 self-center text-xs font-semibold text-zinc-500"
          >
            Clear
          </button>
        ) : null}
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
              className="relative z-[1] shrink-0 w-[2.85rem] md:w-[3.4rem] flex flex-col items-center gap-0.5 md:gap-1 py-0 md:py-0.5 touch-manipulation select-none"
            >
              <span
                className={`hidden md:block h-3 text-[9px] font-bold uppercase tracking-wide ${
                  showMonth ? "text-zinc-400" : "text-transparent"
                }`}
              >
                {format(date, "MMM")}
              </span>
              <span
                className={`text-[10px] font-semibold ${
                  active || isToday(date) || isTomorrow(date) ? "text-rose-500" : sat || sun ? "text-zinc-700" : "text-zinc-400"
                }`}
              >
                {label}
              </span>
              <span
                className={`flex h-9 w-9 items-center justify-center rounded-full text-sm font-bold transition ${
                  active
                    ? "bg-zinc-900 text-white"
                    : count
                    ? "bg-white text-zinc-900 ring-1 ring-[#EBEBEB]"
                    : "text-zinc-500 hover:bg-zinc-50"
                }`}
              >
                {format(date, "d")}
              </span>
              <span className={`h-1.5 w-1.5 rounded-full ${count ? "bg-rose-500" : "bg-transparent"}`} />
            </button>
          )
        })}
      </div>
    </div>
  )
}
