"use client"

import Link from "next/link"
import { getHomepageTopDestinations, destinationSlug } from "@/lib/destinations"
import { getDestinationGuide } from "@/lib/destinationGuides"
import { ActivityCard } from "@/components/activity/ActivityCard"
import type { HandpickedTour } from "@/app/actions/homepage-activities"

const railClass =
  "flex w-full min-w-0 gap-3 md:gap-6 overflow-x-auto hide-scrollbar pb-1 -mx-4 px-4 md:mx-0 md:px-0"
const cardClass = "shrink-0 w-[calc(50%-0.4rem)] md:w-[calc(25%-1.125rem)] group"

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
    <section className="py-4 md:py-6">
      <RailHeader title="Top destinations" href="/destinations" label="Explore" />
      <div className={railClass}>
        {destinations.map((dest) => {
          const guide = getDestinationGuide(dest.name)
          return (
            <Link
              key={dest.id}
              href={`/destinations?dest=${destinationSlug(dest.name)}`}
              prefetch
              className={cardClass}
            >
              <div className="flex flex-col min-h-0">
                <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-zinc-900 shadow-sm">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={dest.image}
                    alt={dest.name}
                    className="absolute inset-0 h-full w-full object-cover"
                  />
                  <div className="absolute bottom-2 left-2 right-2 z-10">
                    <span className="inline-block uppercase font-bold tracking-wider rounded-full px-2.5 py-1 text-[10px] bg-white/90 text-zinc-900 shadow-sm">
                      {dest.name}
                    </span>
                  </div>
                </div>
                {guide ? (
                  <p className="mt-1.5 px-0.5 text-[11px] md:text-xs font-medium text-zinc-800 truncate">
                    {guide.region}
                  </p>
                ) : null}
              </div>
            </Link>
          )
        })}
      </div>
    </section>
  )
}
