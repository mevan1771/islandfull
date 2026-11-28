"use client"

import Image from "next/image"
import Link from "next/link"
import { MapPin } from "lucide-react"
import { getHomepageTopDestinations, destinationSlug } from "@/lib/destinations"
import { getDestinationGuide } from "@/lib/destinationGuides"
import { formatUSD } from "@/lib/utils"
import { markHomeScrollForRestore, markPageReturn } from "@/lib/home-scroll"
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

function RailPhoto({ src, priority }: { src: string; priority?: boolean }) {
  return (
    <div className="relative aspect-square w-full overflow-hidden rounded-xl md:rounded-3xl bg-zinc-100 shadow-md">
      <Image
        src={src}
        alt=""
        fill
        priority={priority}
        sizes="(max-width: 768px) 50vw, 25vw"
        className="object-cover"
      />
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
          <Link
            key={tour.id}
            href={`/activity/${tour.slug}`}
            prefetch
            className={cardClass}
            onPointerDown={() => {
              markHomeScrollForRestore(tour.slug)
              markPageReturn()
            }}
          >
            <div className="flex flex-col gap-2">
              <RailPhoto src={tour.coverImage} priority={index < 2} />
              <div className="px-1 sm:px-0">
                <h3 className="text-xs sm:text-sm md:text-base font-semibold text-zinc-900 leading-tight line-clamp-2">
                  {tour.title}
                </h3>
                <p className="mt-1 flex items-center gap-1 text-xs sm:text-sm text-gray-500 truncate">
                  <MapPin className="w-3 h-3 shrink-0" />
                  {tour.location.replace(", Sri Lanka", "")}
                </p>
                <p className="mt-1 text-sm font-bold text-zinc-900">{formatUSD(tour.priceUsd)}</p>
              </div>
            </div>
          </Link>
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
