"use client"

import { useSearchParams } from "next/navigation"
import { PAGE_SHELL } from "@/lib/page-shell"
import { formatEventWhen, isTicketedEvent, isWeekendEvent, parseEventDateIso } from "@/lib/events"
import { ActivityCard } from "@/components/activity/ActivityCard"
import { EventTimeline } from "./EventTimeline"
import { EventCategoryChips } from "./EventCategoryChips"
import { HomeFilters } from "@/components/home/HomeFilters"
import { MobileSearch } from "@/components/home/MobileSearch"
import type { EventRow } from "@/lib/events-feed"

type Props = {
  events: EventRow[]
  categories?: { slug: string | null; name: string | null; icon_url?: string | null }[]
}

export function EventsBrowse({ events, categories = [] }: Props) {
  const searchParams = useSearchParams()
  const category = searchParams.get("category") || ""
  const weekend = searchParams.get("when") === "weekend"
  const day = searchParams.get("date") || searchParams.get("day") || ""
  const location = (searchParams.get("location") || "").trim().toLowerCase()

  const visible = events.filter((event) => {
    if (category && event.categories?.slug !== category) return false
    if (location) {
      const hay = `${event.location || ""} ${event.title}`.toLowerCase()
      if (!hay.includes(location)) return false
    }
    if (day === "tbc") return !parseEventDateIso(event.duration)
    if (day) return parseEventDateIso(event.duration) === day
    if (weekend) return isWeekendEvent(event.duration)
    return true
  })

  return (
    <>
      <div className="home-search-chrome bg-[#F7F7F7] border-b border-[#EBEBEB]">
        <MobileSearch />
        <HomeFilters />
        <div className="sm:hidden h-14" aria-hidden />
        <div className={`${PAGE_SHELL} pt-2 pb-2`}>
          <EventTimeline events={events} />
          <div className="mt-1">
            <EventCategoryChips categories={categories} />
          </div>
        </div>
      </div>

      <section className="bg-white pt-3 pb-16 md:pt-6 md:pb-8">
        <div className={PAGE_SHELL}>
          {visible.length === 0 ? (
            <div className="py-16 text-center">
              <p className="text-lg font-semibold text-zinc-900">
                {day || weekend || location ? "No events match this search" : "No events listed yet"}
              </p>
              <p className="mt-2 text-sm text-zinc-500">
                Try another date on the timeline, or search a different place.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:gap-6 lg:grid-cols-4">
              {visible.map((event) => {
                const ticketed = isTicketedEvent(event.duration, event.booking_type, event.event_ticketed)
                return (
                  <ActivityCard
                    key={event.id}
                    id={event.id}
                    title={event.title}
                    slug={event.slug}
                    location={event.location || "Sri Lanka"}
                    duration={formatEventWhen(event.duration)}
                    priceUsd={ticketed ? event.price_usd || 0 : 0}
                    coverImage={event.card_image_url || event.cover_image_url || "/placeholder.jpg"}
                  />
                )
              })}
            </div>
          )}
        </div>
      </section>
    </>
  )
}
