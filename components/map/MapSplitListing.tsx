"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { ChevronLeft, MapPin } from "lucide-react"
import ReactMarkdown from "react-markdown"
import { getSplitListingBySlug } from "@/app/actions/split-listing"
import type { MapTour } from "@/components/map/InteractiveMap"
import { ActivityHeroCollage } from "@/components/activity/ActivityHeroCollage"
import { ActivityMetaBar } from "@/components/activity/ActivityMetaBar"
import { ActivityGallery } from "@/components/activity/ActivityGallery"
import { ActivityReviews } from "@/components/activity/ActivityReviews"
import { BookingDrawer } from "@/components/activity/BookingDrawer"
import { EventInfoPanel } from "@/components/events/EventInfoPanel"
import { FaqAccordion } from "@/components/activity/FaqAccordion"
import { InclusionBullets } from "@/components/activity/InclusionBullets"
import { FavoriteButton } from "@/components/ui/FavoriteButton"
import { formatEventWhen, isTicketedEvent, parseEventDateIso } from "@/lib/events"
import { zipInclusionItems } from "@/lib/inclusions"
import { isLiveViewDay } from "@/lib/view-proof"

export function MapSplitListing({ tour, onBack }: { tour: MapTour; onBack: () => void }) {
  const [payload, setPayload] = useState<Awaited<ReturnType<typeof getSplitListingBySlug>> | undefined>(undefined)
  const slug = tour.slug || ""

  useEffect(() => {
    let cancelled = false
    setPayload(undefined)
    if (!slug) {
      setPayload(null)
      return
    }
    getSplitListingBySlug(slug).then((data) => {
      if (!cancelled) setPayload(data)
    })
    return () => {
      cancelled = true
    }
  }, [slug])

  const activity = payload?.activity
  const href = tour.listingHref || `/activity/${slug}`
  const isPlace = activity?.category_type === "place"
  const isEvent = activity?.category_type === "event"
  const eventTicketed = isEvent
    ? isTicketedEvent(activity.duration, activity.booking_type, activity.event_ticketed)
    : false
  const eventDateIso = parseEventDateIso(activity?.duration)
  const reviewCount = activity?.reviews ? activity.reviews.length : 0
  const avgRating =
    reviewCount > 0
      ? activity.reviews.reduce((acc: number, r: { rating: number }) => acc + r.rating, 0) / reviewCount
      : undefined
  const liveViewsToday = activity && isLiveViewDay(activity.views_today_on) ? activity.views_today || 0 : 0
  const allBlackoutDates = [...(activity?.blackout_dates || []), ...(payload?.blockedDates || [])]
  const inclusionItems = activity ? zipInclusionItems(activity.inclusions, activity.inclusion_icons) : []
  const exchangeRate = payload?.exchangeRate || 300

  return (
    <div className="bg-white min-h-full">
      <div className="sticky top-0 z-30 flex h-12 items-center justify-between gap-3 border-b border-[#EBEBEB] bg-white/95 px-4 backdrop-blur-md">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1 rounded-full px-1 py-1 text-sm font-semibold text-zinc-800 hover:bg-zinc-100"
        >
          <ChevronLeft className="h-5 w-5" />
          Back to results
        </button>
        <FavoriteButton activityId={tour.id} variant="inline" />
      </div>

      {payload === undefined ? (
        <div className="space-y-4 p-4">
          <div className="h-[220px] animate-pulse rounded-3xl bg-zinc-100" />
          <div className="h-8 w-2/3 animate-pulse rounded-lg bg-zinc-100" />
          <div className="h-24 animate-pulse rounded-lg bg-zinc-100" />
        </div>
      ) : !activity ? (
        <div className="p-6">
          <h1 className="text-2xl font-bold text-zinc-900">{tour.title}</h1>
          <p className="mt-1 text-sm text-zinc-500">{tour.location}</p>
          <p className="mt-4 text-sm text-zinc-600">{tour.description || "Open the full listing to see every detail and book."}</p>
          <Link
            href={href}
            className="mt-6 inline-flex rounded-full bg-zinc-900 px-5 py-2.5 text-sm font-semibold text-white"
          >
            Open full page
          </Link>
        </div>
      ) : (
        <>
          <ActivityHeroCollage
            compact
            coverUrl={activity.cover_image_url || tour.cover_image_url || "/placeholder.jpg"}
            galleryUrls={activity.gallery_urls}
            title={activity.title}
            location={activity.location}
          />

          <div className="px-4 pb-16 pt-4 md:pt-2">
            <div className="flex flex-col gap-8 xl:flex-row xl:items-start">
              <div className="min-w-0 flex-1 space-y-8">
                <div className="space-y-2.5">
                  <h1 className="text-2xl font-bold tracking-tight text-slate-700 md:text-3xl">{activity.title}</h1>
                  <ActivityMetaBar
                    tourId={activity.id}
                    location={activity.location}
                    duration={isEvent ? formatEventWhen(activity.duration) : activity.duration}
                    capacityLabel={
                      activity.min_guests && activity.min_guests > 1
                        ? `${activity.min_guests}-${activity.max_capacity}`
                        : `${activity.max_capacity}`
                    }
                    initialViews={activity.view_count || 0}
                    initialViewsToday={liveViewsToday}
                    dealEndDate={activity.deal_end_date}
                    hasActiveDeal={Boolean(
                      activity.discount_price &&
                        activity.deal_end_date &&
                        new Date(activity.deal_end_date) > new Date()
                    )}
                    hideCapacity={isPlace || isEvent}
                  />
                </div>

                <section>
                  <h2 className="mb-2 text-lg font-bold text-gray-900">
                    {isPlace ? "About this place" : isEvent ? "About this event" : "About this experience"}
                  </h2>
                  <div className="space-y-3 text-sm font-medium leading-relaxed text-slate-600/80 md:text-base [&>p]:mb-2 [&>strong]:font-bold [&>strong]:text-slate-700/80 [&>ul]:mt-4 [&>ul]:list-disc [&>ul]:pl-6 [&>ul>li]:my-1 [&>ul>li]:pl-1 [&>ul>li::marker]:text-rose-500">
                    <ReactMarkdown>{activity.description || ""}</ReactMarkdown>
                  </div>
                  {!isPlace ? (
                    <div className="mt-5 w-fit rounded-2xl border border-zinc-100 bg-zinc-50 p-4">
                      <p className="text-xs font-bold uppercase tracking-wide text-zinc-400">Hosted by</p>
                      <p className="font-bold text-slate-700">
                        {activity.hosts?.name || activity.provider_name || "IslandFull Partner"}
                      </p>
                    </div>
                  ) : null}
                </section>

                {inclusionItems.length ? (
                  <section>
                    <h2 className="mb-3 text-lg font-bold text-gray-900">
                      {isPlace ? "Useful tips" : "What's included"}
                    </h2>
                    <InclusionBullets items={inclusionItems} variant={isPlace ? "place" : undefined} />
                  </section>
                ) : null}

                <FaqAccordion faqs={activity.faqs} />
                <ActivityGallery galleryUrls={activity.gallery_urls} />
                <ActivityReviews reviews={activity.reviews} />
              </div>

              <div className="w-full shrink-0 xl:sticky xl:top-16 xl:w-[340px]">
                {isPlace ? (
                  <div className="rounded-3xl border border-zinc-200 bg-white p-6 shadow-sm">
                    <p className="text-xs font-bold uppercase tracking-wide text-zinc-400">Must see</p>
                    <p className="mt-2 text-2xl font-bold text-zinc-900">Free to visit</p>
                    <div className="mt-5 flex items-start gap-2 text-sm text-zinc-700">
                      <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-rose-500" />
                      <span>{activity.location}</span>
                    </div>
                  </div>
                ) : isEvent && !eventTicketed ? (
                  <EventInfoPanel
                    title={activity.title}
                    location={activity.location}
                    duration={activity.duration}
                    checkoutSlot="desktop"
                  />
                ) : (
                  <BookingDrawer
                    activityId={activity.id}
                    title={activity.title}
                    priceUsd={activity.price_usd}
                    priceLkrApprox={Math.round((activity.price_usd || 0) * exchangeRate)}
                    maxCapacity={activity.max_capacity}
                    minGuests={activity.min_guests}
                    pricingTiers={activity.pricing_tiers}
                    tourOptions={activity.tour_options}
                    paymentStrategy={activity.payment_strategy}
                    hasPickup={activity.has_pickup}
                    blackoutDates={allBlackoutDates}
                    isHiddenGem={activity.is_hidden_gem}
                    rating={avgRating}
                    reviewCount={reviewCount}
                    minNoticeDays={activity.min_notice_days}
                    bookingType={activity.booking_type || "single_day"}
                    pricingModel={activity.pricing_model || "per_person"}
                    categoryType={activity.category_type}
                    hostAvatar={activity.hosts?.avatar_url || activity.hosts?.image_url}
                    hostName={activity.hosts?.name || activity.provider_name}
                    cancellationTierData={payload.cancellationTierData}
                    discountPrice={activity.discount_price}
                    dealEndDate={activity.deal_end_date}
                    priceSuffix={activity.price_suffix}
                    allowOffers={!!activity.allow_offers}
                    checkoutSlot="desktop"
                    lockedDate={isEvent ? eventDateIso : null}
                  />
                )}
                <Link href={href} className="mt-3 block text-center text-sm font-semibold text-zinc-500 hover:text-zinc-900">
                  Open full page
                </Link>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
