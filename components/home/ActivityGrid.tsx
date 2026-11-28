"use client"

import { useEffect, useState, useTransition } from "react"
import { ActivityCard } from "@/components/activity/ActivityCard"
import { useFavorites } from "@/hooks/useFavorites"
import { SpotlightCarousel } from "@/components/home/SpotlightCarousel"
import { fetchHomepageActivities } from "@/app/actions/homepage-activities"
import { fetchActivitiesByIds } from "@/app/actions/wishlist"
import {
  HOMEPAGE_PAGE_SIZE,
  type HomepageActivity,
  type HomepageActivityFilters,
} from "@/lib/homepage-feed"
import type { SpotlightConfig } from "@/components/admin/SpotlightClient"
import { TransportPlanEntry } from "@/components/home/TransportPlanEntry"
import { HandpickedToursRail, TopDestinationsRail } from "@/components/home/HomeEditorialRails"
import { useExploreMapStore } from "@/store/useExploreMapStore"
import type { HandpickedTour } from "@/app/actions/homepage-activities"

type MustSeePlace = {
  id: string
  title: string
  slug: string
  location: string
  duration?: string | null
  coverImage: string
}

type GridCell =
  | { type: "tour"; act: HomepageActivity }
  | { type: "place"; place: MustSeePlace }

interface ActivityGridProps {
  activities: HomepageActivity[]
  total: number
  currentCategory: string
  filters: HomepageActivityFilters
  spotlightSlides?: SpotlightConfig[] | null
  mustSeePlaces?: MustSeePlace[]
  handpickedTours?: HandpickedTour[]
  showDestinationRail?: boolean
}

function ActivityCardFromItem({ act, priority = false }: { act: HomepageActivity; priority?: boolean }) {
  return (
    <ActivityCard
      id={act.id}
      title={act.title}
      slug={act.slug}
      location={act.location}
      duration={act.duration}
      priceUsd={act.priceUsd}
      coverImage={act.coverImage}
      isHiddenGem={act.isHiddenGem}
      rating={act.rating}
      reviewCount={act.reviewCount}
      pricingModel={act.pricingModel as any}
      maxGuests={act.maxGuests}
      priceSuffix={act.price_suffix || undefined}
      discountPrice={act.discount_price || undefined}
      dealEndDate={act.deal_end_date || undefined}
      pricingTiers={act.pricingTiers}
      allowOffers={act.allowOffers}
      href={act.listingHref}
      priority={priority}
    />
  )
}

function PlaceCard({ place, priority = false }: { place: MustSeePlace; priority?: boolean }) {
  return (
    <ActivityCard
      id={place.id}
      title={place.title}
      slug={place.slug}
      location={place.location}
      duration={place.duration || ""}
      priceUsd={0}
      coverImage={place.coverImage || "/placeholder.jpg"}
      variant="place"
      priority={priority}
    />
  )
}

function fitToColumns(
  cells: GridCell[],
  leftoverPlaces: MustSeePlace[],
  columns: number,
  remainder = 0
): GridCell[] {
  const fits = (n: number) => n % columns === remainder
  const out = [...cells]
  let pi = 0
  while (!fits(out.length) && pi < leftoverPlaces.length) {
    out.push({ type: "place", place: leftoverPlaces[pi++] })
  }
  while (!fits(out.length)) {
    const idx = out.findLastIndex((cell) => cell.type === "place")
    if (idx < 0) break
    out.splice(idx, 1)
  }
  return out
}

function withMustSeeSlots(tours: HomepageActivity[], places: MustSeePlace[], remainder = 0, columns = 4): GridCell[] {
  const cells: GridCell[] = []
  let pi = 0
  for (let i = 0; i < tours.length; i++) {
    cells.push({ type: "tour", act: tours[i] })
    if ((i + 1) % 3 === 0 && pi < places.length) {
      cells.push({ type: "place", place: places[pi++] })
    }
  }
  return fitToColumns(cells, places.slice(pi), columns, remainder)
}

function Cell({ cell, priority = false }: { cell: GridCell; priority?: boolean }) {
  if (cell.type === "place") {
    return <PlaceCard place={cell.place} priority={priority} />
  }
  return <ActivityCardFromItem act={cell.act} priority={priority} />
}

export function ActivityGrid({
  activities,
  total,
  currentCategory,
  filters,
  spotlightSlides,
  mustSeePlaces = [],
  handpickedTours = [],
  showDestinationRail = false,
}: ActivityGridProps) {
  const { favorites, isHydrated } = useFavorites()
  const mapOpen = useExploreMapStore((s) => s.open)
  const gridCols = mapOpen
    ? "grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3"
    : "grid grid-cols-2 gap-3 sm:gap-6 lg:grid-cols-4"
  const [items, setItems] = useState(activities)
  const [savedItems, setSavedItems] = useState<HomepageActivity[] | null>(null)
  const [isPending, startTransition] = useTransition()

  useEffect(() => {
    setItems(activities)
  }, [activities])

  useEffect(() => {
    if (currentCategory !== "saved") {
      setSavedItems(null)
      return
    }
    if (!isHydrated) return
    let cancelled = false
    setSavedItems((prev) => prev ?? activities.filter((a) => favorites.includes(a.id)))
    fetchActivitiesByIds(favorites).then((rows) => {
      if (!cancelled) setSavedItems(rows)
    })
    return () => {
      cancelled = true
    }
  }, [currentCategory, isHydrated, favorites, activities])

  let displayActivities = items
  if (currentCategory === "saved") {
    displayActivities = savedItems ?? items.filter((a) => favorites.includes(a.id))
  }

  const injectPlaces =
    filters.vertical !== "event" &&
    filters.vertical !== "transport" &&
    currentCategory !== "saved" &&
    (!filters.category || filters.category === "all")

  const locationQ = (filters.location || "").trim().toLowerCase()
  const placesForGrid = injectPlaces
    ? mustSeePlaces.filter((place) => {
        if (!locationQ) return true
        return (
          place.location.toLowerCase().includes(locationQ) ||
          place.title.toLowerCase().includes(locationQ)
        )
      })
    : []

  const showPlanTile = filters.vertical === "transport" && currentCategory !== "saved"
  const columns = mapOpen ? 3 : 4
  const cells = withMustSeeSlots(displayActivities, placesForGrid, showPlanTile ? columns - 1 : 0, columns)

  const showCollections =
    !mapOpen &&
    currentCategory !== "saved" &&
    !filters.location &&
    (!filters.category || filters.category === "all")
  const showHandpicked = showCollections && handpickedTours.length > 0
  const showDestinations = showCollections && showDestinationRail

  const showSpotlight =
    !mapOpen &&
    currentCategory !== "saved" &&
    Array.isArray(spotlightSlides) &&
    spotlightSlides.length > 0

  const canLoadMore = currentCategory !== "saved" && items.length < total

  const loadMore = () => {
    startTransition(async () => {
      const { activities: next } = await fetchHomepageActivities(filters, items.length, HOMEPAGE_PAGE_SIZE)
      setItems((prev) => {
        const seen = new Set(prev.map((a) => a.id))
        return [...prev, ...next.filter((a) => !seen.has(a.id))]
      })
    })
  }

  if (displayActivities.length === 0 && !showPlanTile) {
    if (currentCategory === "saved") {
      if (!isHydrated || (favorites.length > 0 && savedItems === null)) {
        return <div className="h-40" />
      }
      return (
        <div className="text-center py-20 bg-zinc-50 rounded-3xl border border-zinc-100 max-w-2xl mx-auto">
          <h3 className="text-xl font-bold text-zinc-900 mb-2">You haven't saved any tours yet.</h3>
          <p className="text-zinc-500">Click the heart icon on a tour to save it here for later!</p>
        </div>
      )
    }

    return (
      <div className="text-center py-20 bg-zinc-50 rounded-3xl border border-zinc-100">
        <h3 className="text-xl font-bold text-zinc-900 mb-2">
          {currentCategory === "saved" ? "No activities found" : filters.vertical === "hotel" ? "No hotels listed yet" : "No activities found"}
        </h3>
        <p className="text-zinc-500">
          {filters.vertical === "hotel"
            ? "Published hotels will show up here after they are added in admin."
            : "Try adjusting your search filters to see more results."}
        </p>
      </div>
    )
  }

  const planOffset = showPlanTile ? 1 : 0
  const leadingCount = 8 - planOffset
  const leading = cells.slice(0, leadingCount)
  const desktopOnlyBeforeSpotlight = cells.slice(leadingCount, leadingCount + 4)
  const trailing = cells.slice(leadingCount + 4)

  return (
    <div>
      {showDestinations ? <TopDestinationsRail /> : null}

      {showDestinations ? (
        <h2 className="mb-3 text-base md:text-lg font-bold text-zinc-900">
          {filters.vertical === "hotel" ? "Hotels" : "Tours"}
        </h2>
      ) : null}

      <div className={gridCols}>
        {showPlanTile ? <TransportPlanEntry /> : null}
        {leading.map((cell, index) => (
          <Cell
            key={cell.type === "place" ? `p-${cell.place.id}` : cell.act.id}
            cell={cell}
            priority={index < 4}
          />
        ))}
      </div>

      {showHandpicked ? <HandpickedToursRail tours={handpickedTours} /> : null}

      <div className={gridCols}>
        {showSpotlight ? (
          <div className="hidden md:contents">
            {desktopOnlyBeforeSpotlight.map((cell) => (
              <Cell key={cell.type === "place" ? `p-${cell.place.id}` : cell.act.id} cell={cell} />
            ))}
          </div>
        ) : (
          desktopOnlyBeforeSpotlight.map((cell) => (
            <Cell key={cell.type === "place" ? `p-${cell.place.id}` : cell.act.id} cell={cell} />
          ))
        )}
      </div>

      {showSpotlight && (
        <div className="mt-4 md:mt-8 -mx-4 md:mx-0">
          <SpotlightCarousel slides={spotlightSlides} embedded />
        </div>
      )}

      {(trailing.length > 0 || (showSpotlight && desktopOnlyBeforeSpotlight.length > 0)) && (
        <div className={`${gridCols} mt-4 md:mt-8`}>
          {showSpotlight && (
            <div className="contents md:hidden">
              {desktopOnlyBeforeSpotlight.map((cell) => (
                <Cell
                  key={cell.type === "place" ? `p-${cell.place.id}-m` : `${cell.act.id}-m`}
                  cell={cell}
                />
              ))}
            </div>
          )}
          {trailing.map((cell) => (
            <Cell key={cell.type === "place" ? `p-${cell.place.id}` : cell.act.id} cell={cell} />
          ))}
        </div>
      )}

      {currentCategory !== "saved" && total > 0 && (
        <div className="flex flex-col items-center gap-3 mt-5 mb-0">
          <p className="text-sm text-zinc-500">
            Showing {Math.min(displayActivities.length, total)} of {total}
          </p>
          {canLoadMore && (
            <button
              type="button"
              onClick={loadMore}
              disabled={isPending}
              className="bg-zinc-900 hover:bg-black disabled:opacity-60 text-white px-6 py-2.5 rounded-full text-sm font-medium transition-colors"
            >
              {isPending ? "Loading…" : "Show more"}
            </button>
          )}
        </div>
      )}
    </div>
  )
}
