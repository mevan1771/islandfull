import type { Metadata } from "next"
import { EventsBrowse } from "@/components/events/EventsBrowse"
import { fetchEventCategories, fetchPublishedEvents } from "@/lib/events-feed"
import { HomeVerticalBar } from "@/components/home/HomeVerticalBar"

export const dynamic = "force-dynamic"

export const metadata: Metadata = {
  title: "Events in Sri Lanka",
  description:
    "One-day parties, music festivals, cultural shows, perahera nights, and food markets across Sri Lanka. Book tickets or just get the details.",
}

export default async function EventsPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; when?: string; day?: string }>
}) {
  const params = await searchParams
  const category = params.category?.trim() || undefined
  const weekend = params.when === "weekend"
  const day = params.day?.trim() || undefined
  const [events, categories] = await Promise.all([
    fetchPublishedEvents({ category }),
    fetchEventCategories(),
  ])

  return (
    <main className="min-h-screen bg-[#F7F7F7] pt-14 md:pt-20">
      <EventsBrowse events={events} categories={categories} category={category} weekend={weekend} day={day} />
      <HomeVerticalBar />
    </main>
  )
}
