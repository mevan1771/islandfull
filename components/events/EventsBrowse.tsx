import Link from "next/link"
import { PAGE_SHELL } from "@/lib/page-shell"
import { EVENT_CATEGORY_EMOJI, EVENT_CATEGORY_SEEDS } from "@/lib/event-categories"
import { isWeekendEvent, parseEventDateIso } from "@/lib/events"
import { EventCard } from "./EventCard"
import { EventTimeline } from "./EventTimeline"
import type { EventRow } from "@/lib/events-feed"

type Props = {
  events: EventRow[]
  categories?: { slug: string | null; name: string | null; icon_url: string | null }[]
  category?: string
  weekend?: boolean
  day?: string
}

export function EventsBrowse({ events, categories = [], category, weekend, day }: Props) {
  const seedChips = EVENT_CATEGORY_SEEDS.map((c) => ({ slug: c.slug, name: c.name, emoji: c.emoji, icon: null as string | null }))
  const extra = categories
    .filter((c) => c.slug && !seedChips.some((s) => s.slug === c.slug))
    .map((c) => ({
      slug: c.slug || "",
      name: c.name || "Event",
      emoji: EVENT_CATEGORY_EMOJI[c.slug || ""] || "🎉",
      icon: c.icon_url,
    }))
  const chips = [
    { slug: "", name: "All nights", emoji: "✨", icon: null as string | null },
    ...seedChips.map((s) => ({
      ...s,
      icon: categories.find((c) => c.slug === s.slug)?.icon_url || null,
    })),
    ...extra,
  ]

  const hrefFor = (slug: string) => {
    const params = new URLSearchParams()
    if (slug) params.set("category", slug)
    if (day) params.set("day", day)
    else if (weekend) params.set("when", "weekend")
    const q = params.toString()
    return q ? `/events?${q}` : "/events"
  }

  const visible = day
    ? day === "tbc"
      ? events.filter((event) => !parseEventDateIso(event.duration))
      : events.filter((event) => parseEventDateIso(event.duration) === day)
    : weekend
    ? events.filter((event) => isWeekendEvent(event.duration))
    : events

  return (
    <div className={`${PAGE_SHELL} py-8 sm:py-12`}>
      <div className="max-w-3xl mb-8">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-rose-500">One night only</p>
        <h1 className="mt-2 text-3xl sm:text-4xl font-bold tracking-tight text-zinc-900">What&apos;s on in Sri Lanka</h1>
        <p className="mt-3 text-zinc-600 leading-relaxed">
          Slide the timeline from the soonest night to the last one listed. Tap a day to see only that date, then pick a
          vibe if you want.
        </p>
      </div>

      <EventTimeline events={events} category={category} weekend={weekend} day={day} />

      <div className="flex gap-3 overflow-x-auto pb-2 -mx-4 px-4 sm:mx-0 sm:px-0 scrollbar-none">
        {chips.map((chip) => {
          const active = (chip.slug || "") === (category || "")
          return (
            <Link
              key={chip.slug || "all"}
              href={hrefFor(chip.slug)}
              className={`shrink-0 flex flex-col items-center gap-2 w-[4.75rem] sm:w-[5.25rem] ${
                active ? "text-zinc-900" : "text-zinc-500 hover:text-zinc-800"
              }`}
            >
              <span
                className={`flex h-14 w-14 items-center justify-center rounded-2xl text-2xl border transition ${
                  active
                    ? "bg-rose-50 border-rose-200 shadow-sm"
                    : "bg-white border-[#EBEBEB]"
                }`}
              >
                {chip.icon ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={chip.icon} alt="" className="h-9 w-9 object-contain" />
                ) : (
                  EVENT_CATEGORY_EMOJI[chip.slug] || chip.emoji
                )}
              </span>
              <span className={`text-[11px] font-semibold text-center leading-tight ${active ? "text-zinc-900" : ""}`}>
                {chip.name}
              </span>
            </Link>
          )
        })}
      </div>

      {visible.length === 0 ? (
        <div className="mt-14 rounded-3xl border border-dashed border-zinc-200 bg-white p-10 text-center">
          <p className="text-lg font-bold text-zinc-900">Nothing on this day yet</p>
          <p className="mt-2 text-zinc-500">Pick another night on the timeline, or WhatsApp us a night we should add.</p>
          <a
            href="https://wa.me/447342573235?text=Hi%20Islandfull%2C%20I%20have%20an%20event%20to%20share"
            className="inline-flex mt-5 h-11 px-5 items-center rounded-xl bg-[#25D366] text-white font-semibold"
          >
            Message IslandFull
          </a>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {visible.map((event) => (
            <EventCard key={event.id} event={event} />
          ))}
        </div>
      )}
    </div>
  )
}
