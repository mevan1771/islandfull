import { Suspense } from "react"
import type { Metadata } from "next"
import { EventsBrowse } from "@/components/events/EventsBrowse"
import { fetchEventCategories, fetchPublishedEvents } from "@/lib/events-feed"
import { HomeVerticalBar } from "@/components/home/HomeVerticalBar"
import { HeaderThemeSetter } from "@/components/layout/HeaderThemeSetter"
import { pageMeta } from "@/lib/seo"

export const dynamic = "force-dynamic"

export const metadata: Metadata = pageMeta({
  title: "Events in Sri Lanka — parties, festivals and perahera nights",
  description:
    "One-day parties, music festivals, cultural shows, perahera nights, and food markets across Sri Lanka. Book tickets or just get the details.",
  path: "/events",
})

export default async function EventsPage() {
  const [events, categories] = await Promise.all([fetchPublishedEvents(), fetchEventCategories()])

  return (
    <main className="min-h-screen bg-[#F7F7F7] pt-14 md:pt-20">
      <HeaderThemeSetter useDarkTextDesktop useDarkTextMobile />
      <Suspense fallback={null}>
        <EventsBrowse events={events} categories={categories} />
      </Suspense>
      <HomeVerticalBar />
    </main>
  )
}
