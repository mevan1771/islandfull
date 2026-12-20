import Image from "next/image"
import Link from "next/link"
import { formatEventWhen, isTicketedEvent } from "@/lib/events"
import { EVENT_CATEGORY_EMOJI } from "@/lib/event-categories"
import type { EventRow } from "@/lib/events-feed"

export function EventCard({ event }: { event: EventRow }) {
  const image = event.card_image_url || event.cover_image_url || "/placeholder.jpg"
  const slug = event.categories?.slug || ""
  const emoji = EVENT_CATEGORY_EMOJI[slug] || "🎉"
  const ticketed = isTicketedEvent(event.duration, event.booking_type, event.event_ticketed)
  const when = formatEventWhen(event.duration)

  return (
    <Link
      href={`/activity/${event.slug}`}
      className="group block rounded-3xl overflow-hidden bg-white border border-[#EBEBEB] shadow-sm hover:shadow-md transition-shadow"
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-zinc-100">
        <Image
          src={image}
          alt={event.title}
          fill
          className="object-cover transition-transform duration-500 group-hover:scale-[1.04]"
          sizes="(max-width: 768px) 100vw, 25vw"
        />
        <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/55 to-transparent" />
        <div className="absolute left-3 top-3 flex items-center gap-1.5 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-bold text-zinc-800 shadow-sm">
          <span aria-hidden>{emoji}</span>
          <span>{event.categories?.name || "Event"}</span>
        </div>
        <div className="absolute left-3 bottom-3 right-3 flex items-end justify-between gap-2">
          <span className="text-[13px] font-bold text-white drop-shadow-sm">{when}</span>
          <span
            className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide ${
              ticketed ? "bg-rose-500 text-white" : "bg-white/95 text-zinc-800"
            }`}
          >
            {ticketed ? "Book" : "Free entry"}
          </span>
        </div>
      </div>
      <div className="p-4">
        <h3 className="font-bold text-[15px] text-zinc-900 leading-snug line-clamp-2">{event.title}</h3>
        <p className="mt-1 text-sm text-zinc-500">{event.location || "Sri Lanka"}</p>
        {ticketed && event.price_usd != null && event.price_usd > 0 ? (
          <p className="mt-2 text-sm font-semibold text-zinc-900">
            From ${Number(event.price_usd).toFixed(0)}
            <span className="font-normal text-zinc-500"> / person</span>
          </p>
        ) : (
          <p className="mt-2 text-sm text-zinc-500">Details only — no ticket needed</p>
        )}
      </div>
    </Link>
  )
}
