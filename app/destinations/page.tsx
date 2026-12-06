import { Suspense } from "react"
import { DestinationsView } from "@/components/destinations/DestinationsView"
import { pageMeta } from "@/lib/seo"
import type { Metadata } from "next"

export const metadata: Metadata = pageMeta({
  title: "Sri Lanka destinations — Galle, Mirissa, Kandy, Sigiriya and Yala",
  description:
    "Find tours by place: Galle Fort cooking class, Koggala boat safari, Mirissa surf and turtles, Dambulla and Sigiriya, Yala safaris. Book with local IslandFull hosts.",
  path: "/destinations",
  keywords: [
    "Sri Lanka destinations",
    "Galle Fort cooking class",
    "Koggala lake boat safari",
    "surfing Mirissa",
    "swim with turtles Sri Lanka",
    "Pleasure Island Dambulla",
  ],
})

export default function DestinationsPage() {
  return (
    <Suspense fallback={<div className="w-full min-h-screen bg-gray-50" />}>
      <DestinationsView />
    </Suspense>
  )
}
