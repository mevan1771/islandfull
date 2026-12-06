import { Suspense } from "react"
import { notFound } from "next/navigation"
import { DestinationsView } from "@/components/destinations/DestinationsView"
import { DESTINATIONS, destinationFromSlug, destinationSlug } from "@/lib/destinations"
import { destinationSearchMeta, pageMeta } from "@/lib/seo"
import type { Metadata } from "next"

type Props = { params: Promise<{ slug: string }> }

export function generateStaticParams() {
  return DESTINATIONS.map((dest) => ({ slug: destinationSlug(dest.name) }))
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const dest = destinationFromSlug(slug)
  if (!dest) {
    return pageMeta({
      title: "Sri Lanka destinations",
      description: "Explore Sri Lanka by region and book tours with local hosts.",
      path: "/destinations",
      index: false,
    })
  }
  const copy = destinationSearchMeta(dest.name)
  return pageMeta({
    title: copy.title,
    description: copy.description,
    path: `/destinations/${destinationSlug(dest.name)}`,
    keywords: [dest.name, `${dest.name} tours`, `${dest.name} Sri Lanka`],
  })
}

export default async function DestinationSlugPage({ params }: Props) {
  const { slug } = await params
  if (!destinationFromSlug(slug)) notFound()
  return (
    <Suspense fallback={<div className="w-full min-h-screen bg-gray-50" />}>
      <DestinationsView />
    </Suspense>
  )
}
