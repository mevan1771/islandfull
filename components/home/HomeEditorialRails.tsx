"use client"

import { useEffect, useRef, useState, type ReactNode } from "react"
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
  "shrink-0 snap-start w-[calc((100%-1.25rem)/3.15)] md:w-[calc((100%-7rem)/8)] group flex items-center justify-center"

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
    <div className="mb-1.5 flex items-center justify-between gap-3 md:mb-3">
      <h2 className="text-[13px] md:text-lg font-semibold md:font-bold text-zinc-900">{title}</h2>
      {href && label ? (
        <Link href={href} prefetch className="text-xs md:text-sm font-medium md:font-semibold text-zinc-500 hover:text-zinc-900">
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
        markHomeScrollForRestore(slug)
        markPageReturn()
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
  const scrollerRef = useRef<HTMLDivElement>(null)
  const [peek, setPeek] = useState({ left: false, right: false })

  useEffect(() => {
    const el = scrollerRef.current
    if (!el) return
    const update = () => {
      setPeek({
        left: el.scrollLeft > 6,
        right: el.scrollLeft + el.clientWidth < el.scrollWidth - 6,
      })
    }
    update()
    el.addEventListener("scroll", update, { passive: true })
    const ro = new ResizeObserver(update)
    ro.observe(el)
    return () => {
      el.removeEventListener("scroll", update)
      ro.disconnect()
    }
  }, [destinations.length])

  if (!destinations.length) return null

  return (
    <section className="relative z-[1] -mt-4 pb-1 md:-mt-8 md:pb-2">
      <h2 className="sr-only">Top destinations in Sri Lanka</h2>
      <div className="relative min-w-0">
        {peek.left ? (
          <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-10 bg-gradient-to-r from-white to-transparent" />
        ) : null}
        {peek.right ? (
          <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-10 bg-gradient-to-l from-white to-transparent" />
        ) : null}
      <div
        ref={scrollerRef}
        className="flex w-full min-w-0 items-end gap-2.5 overflow-x-auto hide-scrollbar snap-x snap-mandatory px-0.5 pt-4 pb-1 md:gap-4 md:px-1 md:pt-8 md:pb-1"
      >
        <RailLink href="/destinations" className={destChipClass}>
          <DestCircle src="/images/badges/top-destinations.png?v=1" alt="Top destinations in Sri Lanka" priority />
        </RailLink>
        {destinations.map((dest) => {
          const badge = destinationBadgeFor(dest.name)
          return (
          <RailLink
            key={dest.id}
            href={`/destinations/${destinationSlug(dest.name)}`}
            slug={destinationSlug(dest.name)}
            className={destChipClass}
          >
            {badge ? (
              <DestCircle src={badge.src} alt={dest.name} />
            ) : (
              <div className="flex aspect-square w-full origin-bottom scale-[1.12] md:scale-[1.18] items-center justify-center">
                <div className="flex h-full w-full items-center justify-center rounded-full bg-[#F4F0E8] shadow-[0_4px_12px_rgba(15,23,42,0.2)] ring-1 ring-zinc-200/80 transition-transform duration-300 group-hover:scale-[1.04]">
                  <span className="px-1.5 text-[9px] md:text-[11px] font-bold uppercase tracking-wide text-zinc-700">
                    {dest.name}
                  </span>
                </div>
              </div>
            )}
          </RailLink>
          )
        })}
      </div>
      </div>
    </section>
  )
}

function DestCircle({ src, alt, priority }: { src: string; alt: string; priority?: boolean }) {
  return (
    <div className="flex aspect-square w-full origin-bottom scale-[1.12] md:scale-[1.18] items-center justify-center">
      <div className="h-full w-full overflow-hidden rounded-full shadow-[0_4px_12px_rgba(15,23,42,0.2)] transition-transform duration-300 group-hover:scale-[1.04]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={src}
          alt={alt}
          width={200}
          height={200}
          fetchPriority={priority ? "high" : undefined}
          className="h-full w-full object-contain"
        />
      </div>
    </div>
  )
}
