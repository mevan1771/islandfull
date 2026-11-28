"use client"

import Link from "next/link"
import { getHomepageTopDestinations, destinationSlug } from "@/lib/destinations"
import { ActivityCard } from "@/components/activity/ActivityCard"
import type { HandpickedTour } from "@/app/actions/homepage-activities"

const railClass =
  "flex w-full min-w-0 gap-3 md:gap-6 overflow-x-auto hide-scrollbar pb-1 -mx-4 px-4 md:mx-0 md:px-0"
const destRailClass =
  "flex w-full min-w-0 gap-2.5 md:gap-4 overflow-x-auto hide-scrollbar snap-x snap-mandatory pb-1"
const cardClass = "shrink-0 w-[calc(50%-0.4rem)] md:w-[calc(25%-1.125rem)] group"
const destCardClass =
  "shrink-0 snap-start w-[calc((100%-1.25rem)/3)] md:w-[calc((100%-4rem)/5)] group"

function RailHeader({ title, href, label }: { title: string; href: string; label: string }) {
  return (
    <div className="mb-3 flex items-center justify-between gap-3">
      <h2 className="text-base md:text-lg font-bold text-zinc-900">{title}</h2>
      <Link href={href} prefetch className="text-sm font-semibold text-zinc-500 hover:text-zinc-900">
        {label}
      </Link>
    </div>
  )
}

export function HandpickedToursRail({ tours }: { tours: HandpickedTour[] }) {
  if (!tours.length) return null

  return (
    <section className="py-4 md:py-6">
      <RailHeader title="Must go" href="/?vertical=tour" label="See all" />
      <div className={railClass}>
        {tours.map((tour, index) => (
          <div key={tour.id} className={cardClass}>
            <ActivityCard
              id={tour.id}
              title={tour.title}
              slug={tour.slug}
              location={tour.location}
              duration={tour.duration}
              priceUsd={tour.priceUsd}
              coverImage={tour.coverImage}
              isHiddenGem={tour.isHiddenGem}
              rating={tour.rating}
              reviewCount={tour.reviewCount}
              pricingModel={tour.pricingModel as any}
              maxGuests={tour.maxGuests}
              priceSuffix={tour.price_suffix || undefined}
              discountPrice={tour.discount_price || undefined}
              dealEndDate={tour.deal_end_date || undefined}
              pricingTiers={tour.pricingTiers}
              allowOffers={tour.allowOffers}
              href={`/activity/${tour.slug}`}
              priority={index < 2}
            />
          </div>
        ))}
      </div>
    </section>
  )
}

export function TopDestinationsRail() {
  const destinations = getHomepageTopDestinations()
  if (!destinations.length) return null

  return (
    <section className="pt-1 pb-1 md:pt-2 md:pb-1">
      <RailHeader title="Top destinations" href="/destinations" label="See all" />
      <div className={destRailClass}>
        {destinations.map((dest) => (
          <Link
            key={dest.id}
            href={`/destinations?dest=${destinationSlug(dest.name)}`}
            prefetch
            className={destCardClass}
          >
            <div className="relative aspect-square overflow-hidden rounded-xl md:rounded-3xl bg-zinc-100 shadow-md">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={dest.image}
                alt={dest.name}
                className="absolute inset-0 h-full w-full object-cover"
              />
              <div className="absolute bottom-2 left-2 right-2 z-10">
                <span className="inline-block max-w-full truncate uppercase font-bold tracking-wider rounded-full px-2 py-1 text-[10px] bg-white/90 text-zinc-900 shadow-sm">
                  {dest.name}
                </span>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </section>
  )
}
