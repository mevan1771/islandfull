"use client"

import Image from "next/image"
import Link from "next/link"
import { getHomepageTopDestinations, destinationSlug } from "@/lib/destinations"
import { getDestinationGuide } from "@/lib/destinationGuides"
import { formatUSD } from "@/lib/utils"
import { markHomeScrollForRestore, markPageReturn } from "@/lib/home-scroll"
import type { HandpickedTour } from "@/app/actions/homepage-activities"

const railClass =
  "flex w-full min-w-0 gap-3 overflow-x-auto overscroll-x-contain snap-x snap-mandatory hide-scrollbar touch-pan-x pb-1 -mx-4 px-4 md:mx-0 md:px-0"

function RailHeader({
  title,
  subtitle,
  href,
  label,
}: {
  title: string
  subtitle: string
  href: string
  label: string
}) {
  return (
    <div className="mb-3 flex items-end justify-between gap-3">
      <div className="min-w-0">
        <h2 className="text-[1.05rem] md:text-xl font-bold tracking-tight text-zinc-900">{title}</h2>
        <p className="mt-0.5 text-sm text-zinc-500">{subtitle}</p>
      </div>
      <Link href={href} prefetch className="shrink-0 text-sm font-semibold text-zinc-900">
        {label}
      </Link>
    </div>
  )
}

export function HandpickedToursRail({ tours }: { tours: HandpickedTour[] }) {
  if (!tours.length) return null

  return (
    <section className="py-5 md:py-7">
      <RailHeader
        title="Must go"
        subtitle="Handpicked tours we’d book ourselves"
        href="/?vertical=tour"
        label="See all"
      />
      <div className={railClass}>
        {tours.map((tour, index) => (
          <Link
            key={tour.id}
            href={`/activity/${tour.slug}`}
            prefetch
            className="snap-start shrink-0 w-[9.75rem] md:w-[13.5rem] group"
            onPointerDown={() => {
              markHomeScrollForRestore(tour.slug)
              markPageReturn()
            }}
          >
            <div className="relative aspect-[3/4] overflow-hidden rounded-2xl bg-zinc-200 shadow-sm">
              <Image
                src={tour.coverImage}
                alt=""
                fill
                priority={index < 2}
                sizes="(max-width: 768px) 42vw, 216px"
                className="object-cover"
              />
            </div>
            <p className="mt-2 text-[13px] md:text-sm font-semibold text-zinc-900 leading-snug line-clamp-2">
              {tour.title}
            </p>
            <p className="mt-0.5 text-xs text-zinc-500 truncate">{tour.location.replace(", Sri Lanka", "")}</p>
            <p className="mt-0.5 text-sm font-bold text-zinc-900">{formatUSD(tour.priceUsd)}</p>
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
    <section className="py-5 md:py-7">
      <RailHeader
        title="Top destinations"
        subtitle="The island’s essentials — start here"
        href="/destinations"
        label="Explore"
      />
      <div className={railClass}>
        {destinations.map((dest, index) => {
          const guide = getDestinationGuide(dest.name)
          const href = `/destinations?dest=${destinationSlug(dest.name)}`
          return (
            <Link
              key={dest.id}
              href={href}
              prefetch
              className="snap-start shrink-0 w-[9.75rem] md:w-[13.5rem] group"
            >
              <div className="relative aspect-[3/4] overflow-hidden rounded-2xl bg-zinc-200 shadow-sm">
                <Image
                  src={dest.image}
                  alt=""
                  fill
                  priority={index < 2}
                  sizes="(max-width: 768px) 42vw, 216px"
                  className="object-cover"
                />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent px-3 pb-3 pt-10">
                  <p className="text-white text-sm font-bold leading-tight">{dest.name}</p>
                  {guide?.region ? (
                    <p className="text-white/80 text-[11px] mt-0.5">{guide.region}</p>
                  ) : null}
                </div>
              </div>
            </Link>
          )
        })}
      </div>
    </section>
  )
}
