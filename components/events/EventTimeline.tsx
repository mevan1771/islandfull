"use client"

import { useEffect, useRef } from "react"
import Link from "next/link"
import { format, isToday, isTomorrow, parse } from "date-fns"
import { groupEventsByDay, isWeekendEvent } from "@/lib/events"
import type { EventRow } from "@/lib/events-feed"

function eventsHref(opts: { category?: string; weekend?: boolean; day?: string | null }) {
  const params = new URLSearchParams()
  if (opts.category) params.set("category", opts.category)
  if (opts.day) params.set("day", opts.day)
  else if (opts.weekend) params.set("when", "weekend")
  const q = params.toString()
  return q ? `/events?${q}` : "/events"
}

function dayMeta(iso: string) {
  const date = parse(iso, "yyyy-MM-dd", new Date())
  const weekend = isWeekendEvent(iso)
  const label = isToday(date) ? "Today" : isTomorrow(date) ? "Tomorrow" : format(date, "EEE")
  return {
    weekday: label,
    num: format(date, "d"),
    month: format(date, "MMM"),
    weekend,
  }
}

export function EventTimeline({
  events,
  category,
  weekend,
  day,
}: {
  events: EventRow[]
  category?: string
  weekend?: boolean
  day?: string
}) {
  const days = groupEventsByDay(events)
  const selectedRef = useRef<HTMLAnchorElement>(null)

  useEffect(() => {
    selectedRef.current?.scrollIntoView({ inline: "center", block: "nearest", behavior: "smooth" })
  }, [day, weekend])

  if (days.length === 0) return null

  const allActive = !day && !weekend

  return (
    <section className="sticky top-14 md:top-20 z-20 -mx-4 sm:mx-0 mb-8">
      <div className="bg-white/95 sm:rounded-3xl border-y sm:border border-[#EBEBEB] shadow-sm backdrop-blur px-3 sm:px-5 py-4">
        <div className="flex items-end justify-between gap-3 px-1 mb-3">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-rose-500">When</p>
            <p className="text-sm font-semibold text-zinc-800">Nearest nights first — tap a day</p>
          </div>
          {!allActive ? (
            <Link href={eventsHref({ category })} className="text-xs font-bold text-rose-600 hover:text-rose-700">
              Clear date
            </Link>
          ) : null}
        </div>

        <div className="relative">
          <div className="pointer-events-none absolute inset-x-10 top-[2.35rem] h-px bg-zinc-200" />
          <div className="flex gap-2 overflow-x-auto scrollbar-none snap-x snap-mandatory pb-1 px-1">
            <Link
              href={eventsHref({ category })}
              className={`snap-start shrink-0 w-[4.5rem] flex flex-col items-center gap-1.5 pt-1 ${
                allActive ? "text-zinc-900" : "text-zinc-500"
              }`}
            >
              <span
                className={`flex h-11 w-11 items-center justify-center rounded-full border-2 text-[11px] font-bold ${
                  allActive
                    ? "bg-zinc-900 border-zinc-900 text-white"
                    : "bg-white border-zinc-200"
                }`}
              >
                All
              </span>
              <span className="text-[10px] font-semibold">Any day</span>
            </Link>

            <Link
              ref={!day && weekend ? selectedRef : undefined}
              href={eventsHref({ category, weekend: true })}
              className={`snap-start shrink-0 w-[4.5rem] flex flex-col items-center gap-1.5 pt-1 ${
                !day && weekend ? "text-zinc-900" : "text-zinc-500"
              }`}
            >
              <span
                className={`flex h-11 w-11 items-center justify-center rounded-full border-2 text-lg ${
                  !day && weekend ? "bg-rose-500 border-rose-500 text-white" : "bg-white border-zinc-200"
                }`}
              >
                🌙
              </span>
              <span className="text-[10px] font-semibold">Weekend</span>
            </Link>

            {days.map((bucket) => {
              if (!bucket.iso) {
                const active = day === "tbc"
                return (
                  <Link
                    key="tbc"
                    ref={active ? selectedRef : undefined}
                    href={eventsHref({ category, day: "tbc" })}
                    className={`snap-start shrink-0 w-[4.5rem] flex flex-col items-center gap-1.5 pt-1 ${
                      active ? "text-zinc-900" : "text-zinc-500"
                    }`}
                  >
                    <span
                      className={`flex h-11 w-11 items-center justify-center rounded-full border-2 text-[10px] font-bold ${
                        active ? "bg-rose-500 border-rose-500 text-white" : "bg-white border-dashed border-zinc-300"
                      }`}
                    >
                      TBC
                    </span>
                    <span className="text-[10px] font-semibold">{bucket.count} night{bucket.count === 1 ? "" : "s"}</span>
                  </Link>
                )
              }

              const meta = dayMeta(bucket.iso)
              const active = day === bucket.iso
              const soon = meta.weekday === "Today" || meta.weekday === "Tomorrow"
              return (
                <Link
                  key={bucket.iso}
                  ref={active ? selectedRef : undefined}
                  href={eventsHref({ category, day: bucket.iso })}
                  className={`snap-start shrink-0 w-[4.5rem] flex flex-col items-center gap-1 pt-1 ${
                    active ? "text-zinc-900" : "text-zinc-500 hover:text-zinc-800"
                  }`}
                >
                  <span className={`text-[10px] font-bold uppercase tracking-wide ${soon ? "text-rose-500" : ""}`}>
                    {meta.weekday}
                  </span>
                  <span
                    className={`relative flex h-11 w-11 flex-col items-center justify-center rounded-full border-2 leading-none ${
                      active
                        ? "bg-rose-500 border-rose-500 text-white shadow-md shadow-rose-500/30"
                        : meta.weekend
                        ? "bg-white border-rose-200"
                        : "bg-white border-zinc-200"
                    }`}
                  >
                    <span className="text-sm font-black">{meta.num}</span>
                    <span className="text-[8px] font-bold uppercase opacity-80">{meta.month}</span>
                    {bucket.count > 1 ? (
                      <span
                        className={`absolute -right-1 -top-1 flex h-4 min-w-4 px-1 items-center justify-center rounded-full text-[9px] font-bold ${
                          active ? "bg-white text-rose-600" : "bg-zinc-900 text-white"
                        }`}
                      >
                        {bucket.count}
                      </span>
                    ) : null}
                  </span>
                </Link>
              )
            })}
          </div>
        </div>
      </div>
    </section>
  )
}
