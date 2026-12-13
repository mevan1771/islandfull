"use client"

import { useRef, type ReactNode } from "react"
import Image from "next/image"
import Link from "next/link"
import { getHomepageTopDestinations, destinationSlug } from "@/lib/destinations"
import { destinationBadgeFor } from "@/lib/destination-badges"
import { markHomeScrollForRestore, markPageReturn } from "@/lib/home-scroll"
import type { HandpickedTour } from "@/app/actions/homepage-activities"

const editorialRailClass =
  "flex w-full min-w-0 gap-2.5 md:gap-4 overflow-x-auto hide-scrollbar snap-x snap-mandatory pb-1"
const mustGoCardClass =
  "shrink-0 snap-start w-[calc((100%-1.25rem)/3)] md:w-[calc((100%-4rem)/5)] group"
const destChipClass =
  "shrink-0 snap-start w-[calc((100%-1.25rem)/3)] md:w-[calc((100%-5rem)/6)] group"

function RailHeader({
  title,
  href,
  label,
}: {
  title: string
  href?: string
  label?: string
}) {
  return (
    <div className="mb-3 flex items-center justify-between gap-3">
      <h2 className="text-base md:text-lg font-bold text-zinc-900">{title}</h2>
      {href && label ? (
        <Link href={href} prefetch className="text-sm font-semibold text-zinc-500 hover:text-zinc-900">
          {label}
        </Link>
      ) : null}
    </div>
  )
}

function RailLink({
  href,
  className,
  slug,
  children,
}: {
  href: string
  className?: string
  slug?: string
  children: ReactNode
}) {
  const pointerStart = useRef({ x: 0, y: 0 })
  return (
    <Link
      href={href}
      prefetch
      className={className}
      data-home-card={slug}
      onPointerDown={(event) => {
        pointerStart.current = { x: event.clientX, y: event.clientY }
        if (slug) {
          markHomeScrollForRestore(slug)
          markPageReturn()
        }
      }}
      onClick={(event) => {
        const moved =
          Math.abs(event.clientX - pointerStart.current.x) > 12 ||
          Math.abs(event.clientY - pointerStart.current.y) > 12
        if (moved) {
          event.preventDefault()
          event.stopPropagation()
        }
      }}
    >
      {children}
    </Link>
  )
}

function RailPhoto({
  src,
  alt,
  priority,
}: {
  src: string
  alt: string
  priority?: boolean
}) {
  return (
    <div className="relative aspect-square overflow-hidden rounded-xl md:rounded-3xl bg-zinc-100 shadow-md">
      {src.startsWith("http") ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt={alt} className="absolute inset-0 h-full w-full object-cover" />
      ) : (
        <Image
          src={src || "/placeholder.jpg"}
          alt={alt}
          fill
          priority={priority}
          sizes="(max-width: 768px) 33vw, 20vw"
          className="object-cover"
        />
      )}
    </div>
  )
}

export function HandpickedToursRail({ tours }: { tours: HandpickedTour[] }) {
  if (!tours.length) return null

  return (
    <section className="py-4 md:py-6">
      <RailHeader title="Must go" />
      <div className={editorialRailClass}>
        {tours.map((tour, index) => (
          <RailLink
            key={tour.id}
            href={`/activity/${tour.slug}`}
            slug={tour.slug}
            className={mustGoCardClass}
          >
            <RailPhoto src={tour.coverImage} alt={tour.title} priority={index < 3} />
            <h3 className="mt-1.5 px-0.5 text-xs md:text-sm font-semibold text-zinc-900 leading-tight line-clamp-2 group-hover:text-rose-500 transition-colors">
              {tour.title}
            </h3>
            <p className="mt-0.5 px-0.5 text-[11px] md:text-xs text-zinc-500 truncate">
              {tour.location.replace(", Sri Lanka", "")}
            </p>
          </RailLink>
        ))}
      </div>
    </section>
  )
}

export function TopDestinationsRail() {
  const destinations = getHomepageTopDestinations()
  if (!destinations.length) return null

  return (
    <section className="pt-1 pb-2 md:pt-2 md:pb-3">
      <RailHeader title="Top destinations" href="/destinations" label="See all" />
      <div className={editorialRailClass}>
        {destinations.map((dest) => {
          const badge = destinationBadgeFor(dest.name)
          return (
          <RailLink
            key={dest.id}
            href={`/destinations/${destinationSlug(dest.name)}`}
            className={destChipClass}
          >
            <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-zinc-100 shadow-sm">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={dest.image}
                alt=""
                className="absolute inset-0 h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
              />
              {badge ? (
                <span className="absolute top-1.5 right-1.5 md:top-2 md:right-2">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={badge.src}
                    alt=""
                    width={72}
                    height={72}
                    className="h-11 w-11 md:h-14 md:w-14 object-contain drop-shadow-[0_2px_8px_rgba(0,0,0,0.35)]"
                  />
                </span>
              ) : null}
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 via-black/25 to-transparent px-2.5 pb-2 pt-8">
                <p className="truncate text-xs md:text-sm font-semibold text-white drop-shadow-sm">
                  {dest.name}
                </p>
              </div>
            </div>
          </RailLink>
          )
        })}
      </div>
    </section>
  )
}
