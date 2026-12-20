import { Suspense } from "react"
import type { Metadata } from "next"
import { EventsBrowse } from "@/components/events/EventsBrowse"
import { fetchEventCategories, fetchPublishedEvents } from "@/lib/events-feed"
import { HomeVerticalBar } from "@/components/home/HomeVerticalBar"
import { HomeExploreShell } from "@/components/home/HomeExploreShell"
import { HeaderThemeSetter } from "@/components/layout/HeaderThemeSetter"
import { toMapTours } from "@/lib/map-listings"
import { pageMeta } from "@/lib/seo"

export const dynamic = "force-dynamic"

export const metadata: Metadata = pageMeta({
  title: "Events in Sri Lanka — festivals, shows, parties and more",
  description:
    "Find one-day events across Sri Lanka: music festivals, cultural shows, perahera, food markets, sports, and parties. Book tickets or just get the details.",
  path: "/events",
})

export default async function EventsPage() {
  const [events, categories] = await Promise.all([fetchPublishedEvents(), fetchEventCategories()])
  const mapTours = toMapTours(
    events.map((event) => ({
      ...event,
      category_type: "event",
      categories: event.categories ? [event.categories] : [],
    }))
  )
  const mapCategories = categories.map((category) => ({
    ...category,
    category_type: "event",
  }))

  return (
    <Suspense fallback={null}>
      <HomeExploreShell mapTours={mapTours} categories={mapCategories} vertical="event">
        <main className="min-h-screen bg-[#F7F7F7]">
          <HeaderThemeSetter useDarkTextDesktop useDarkTextMobile />
          <EventsBrowse events={events} categories={categories} />
        </main>
      </HomeExploreShell>
      <HomeVerticalBar />
    </Suspense>
  )
}
