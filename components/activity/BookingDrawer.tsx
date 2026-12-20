"use client"

import { useState, useEffect } from "react"
import { createPortal } from "react-dom"
import { useSearchParams } from "next/navigation"
import { CalendarDays, Users, Phone, CheckCircle2, MapPin, FileText, Gem, MessageCircle, CreditCard } from "lucide-react"
import { Button } from "@/components/ui/button"
import { formatUSD, formatLKR } from "@/lib/utils"
import { validatePromoCode } from "@/app/actions/promo"
import * as Popover from "@radix-ui/react-popover"
import { DayPicker, DateRange } from "react-day-picker"
import { format, parse, isBefore, startOfToday, addDays, differenceInDays } from "date-fns"
import { dayCountLabel, formatDateRangeWithDays } from "@/lib/date-range-label"
import { chargesByDay } from "@/lib/stay-price"
import "react-day-picker/dist/style.css"
import { useUser } from "@clerk/nextjs"
import { FavoriteButton } from "@/components/ui/FavoriteButton"
import { SheetGreetingHeader } from "@/components/activity/SheetGreetingHeader"
import { MakeAnOfferModal } from "@/components/activity/MakeAnOfferModal"
import { getAcceptedOfferForPay } from "@/app/actions/offers"
import { CountdownTimer } from "@/components/ui/CountdownTimer"
import { getCancellationPolicyText, CancellationTierData } from "@/utils/cancellation"
import { Checkbox } from "@/components/ui/checkbox"
import { getLowestPerPersonFromTiers, getMatchingTierPrice, hasPricingTiers } from "@/lib/pricingTiers"
import { clampGuests, parseGuestCount, parseIsoDate, partyNote, readTripSearchFromParams } from "@/lib/trip-search"
import { ensureTripSearchHydrated, useTripSearchStore } from "@/store/useTripSearchStore"

interface BookingDrawerProps {
  activityId: string
  title: string
  priceUsd: number
  priceLkrApprox: number
  maxCapacity: number
  minGuests?: number
  pricingTiers?: Record<string, number> | null
  tourOptions?: { title: string, price_modifier: number }[] | null
  paymentStrategy?: 'no_card' | 'deposit_15' | 'manual_hold' | 'full' | string
  hasPickup?: boolean
  blackoutDates?: string[]
  isHiddenGem?: boolean
  rating?: number
  reviewCount?: number
  minNoticeDays?: number
  bookingType?: 'single_day' | 'multi_day' | 'point_to_point'
  pricingModel?: 'per_person' | 'per_day' | 'flat_rate'
  categoryType?: string
  hostAvatar?: string
  hostName?: string
  cancellationTierData?: CancellationTierData | null
  discountPrice?: number | null
  dealEndDate?: string | null
  priceSuffix?: string | null
  allowOffers?: boolean
  checkoutSlot?: "desktop" | "mobile"
  lockedDate?: string | null
}

export function BookingDrawer({
  activityId,
  title,
  priceUsd,
  priceLkrApprox,
  maxCapacity,
  minGuests = 1,
  pricingTiers,
  tourOptions,
  paymentStrategy = 'full',
  hasPickup = false,
  blackoutDates = [],
  isHiddenGem = false,
  rating,
  reviewCount = 0,
  minNoticeDays = 1,
  bookingType = 'single_day',
  pricingModel = 'per_person',
  categoryType,
  hostAvatar,
  hostName,
  cancellationTierData,
  discountPrice,
  dealEndDate,
  priceSuffix,
  allowOffers = false,
  checkoutSlot,
  lockedDate = null,
}: BookingDrawerProps) {
  const { isSignedIn, user } = useUser()
  const searchParams = useSearchParams()
  const initialTrip = readTripSearchFromParams(searchParams)
  const initialTripDate = initialTrip.date
  const initialTripGuests = initialTrip.guests
  const firstName = user?.firstName || user?.fullName?.split(" ")[0] || ""
  const [mounted, setMounted] = useState(false)
  useEffect(() => {
    setMounted(true)
  }, [])
  useEffect(() => {
    if (!isSignedIn || !user) return
    const name = user.fullName || firstName
    const email = user.primaryEmailAddress?.emailAddress || ""
    if (name) setTouristName(name)
    if (email) setTouristEmail(email)
  }, [isSignedIn, user, firstName])
  const [isOpen, setIsOpen] = useState(false)
  const [offerOpen, setOfferOpen] = useState(false)
  const [step, setStep] = useState<"details" | "processing" | "success">("details")
  const [acceptedOffer, setAcceptedOffer] = useState<{
    id: string
    offer_amount: number
    travel_date: string
    guest_count: number
    guest_name?: string | null
    guest_email?: string | null
    guest_phone?: string | null
    special_notes?: string | null
  } | null>(null)

  const isDateRange =
    bookingType === 'multi_day' ||
    pricingModel === 'per_day' ||
    (categoryType === 'transport' && bookingType !== 'point_to_point')

  // Form state
  const [date, setDate] = useState(isDateRange ? "" : (lockedDate || initialTripDate))
  const [dateRange, setDateRange] = useState<DateRange | undefined>(() => {
    if (!isDateRange || !initialTripDate) return undefined
    const from = parse(initialTripDate, "yyyy-MM-dd", new Date())
    return { from, to: from }
  })
  const [guests, setGuests] = useState(
    initialTripGuests > 0 ? clampGuests(initialTripGuests, minGuests, maxCapacity) : minGuests
  )
  const [whatsapp, setWhatsapp] = useState("")
  const [touristName, setTouristName] = useState("")
  const [touristEmail, setTouristEmail] = useState("")
  const [selectedOption, setSelectedOption] = useState<string>(tourOptions && tourOptions.length > 0 ? tourOptions[0].title : "")
  const [pickupLocation, setPickupLocation] = useState("")
  const [specialRequests, setSpecialRequests] = useState("")
  const [childrenCount] = useState(initialTrip.children)
  const [infantCount] = useState(initialTrip.infants)
  const [fromLocation, setFromLocation] = useState("")
  const [toLocation, setToLocation] = useState("")

  // Promo state
  const [promoInput, setPromoInput] = useState("")
  const [promoError, setPromoError] = useState("")
  const [promoSuccess, setPromoSuccess] = useState("")
  const [appliedPromo, setAppliedPromo] = useState<string | null>(null)
  const [discountUsd, setDiscountUsd] = useState(0)
  const [isApplyingPromo, setIsApplyingPromo] = useState(false)

  useEffect(() => {
    if (lockedDate) setDate(lockedDate)
  }, [lockedDate])

  useEffect(() => {
    if (!mounted) return
    const offerId = searchParams.get("offer")
    if (!offerId) {
      ensureTripSearchHydrated()
      const stored = useTripSearchStore.getState()
      const nextDate = parseIsoDate(searchParams.get("date")) || stored.date
      const nextGuests = parseGuestCount(searchParams.get("guests")) || stored.guests
      if (nextDate) {
        if (isDateRange) {
          const from = parse(nextDate, "yyyy-MM-dd", new Date())
          setDateRange({ from, to: from })
        } else {
          setDate(nextDate)
        }
      }
      if (nextGuests > 0) setGuests(clampGuests(nextGuests, minGuests, maxCapacity))
    }
    if (!offerId) return
    const desktop = window.matchMedia("(min-width: 1024px)").matches
    if (checkoutSlot === "desktop" && !desktop) return
    if (checkoutSlot === "mobile" && desktop) return
    let cancelled = false
    getAcceptedOfferForPay(offerId, activityId).then((offer) => {
      if (cancelled || !offer) return
      setAcceptedOffer(offer)
      setGuests(Math.max(minGuests, Number(offer.guest_count) || minGuests))
      if (offer.guest_name) setTouristName(offer.guest_name)
      if (offer.guest_email) setTouristEmail(offer.guest_email)
      if (offer.guest_phone) setWhatsapp(offer.guest_phone)
      const match = String(offer.special_notes || "").match(/Dates:\s*(\d{4}-\d{2}-\d{2})\s+to\s+(\d{4}-\d{2}-\d{2})/)
      if (isDateRange) {
        const from = parse(offer.travel_date, "yyyy-MM-dd", new Date())
        const to = match?.[2] ? parse(match[2], "yyyy-MM-dd", new Date()) : from
        setDateRange({ from, to })
      } else {
        setDate(offer.travel_date)
      }
      setIsOpen(true)
    })
    return () => {
      cancelled = true
    }
  }, [mounted, activityId, checkoutSlot, isDateRange, minGuests, maxCapacity, searchParams])

  const isDealActive = discountPrice && dealEndDate && new Date(dealEndDate) > new Date();
  const effectivePriceUsd = isDealActive && discountPrice ? discountPrice : (priceUsd || 0);
  const lowestFromTiers = getLowestPerPersonFromTiers(pricingTiers)
  const showFromPrice = hasPricingTiers(pricingTiers) && lowestFromTiers != null

  const getPricingSuffix = () => {
    if (hasPricingTiers(pricingTiers)) return " / 👤"
    if (priceSuffix) return ` ${priceSuffix}`;
    if (pricingModel === 'flat_rate') return ` / 👥`
    if (pricingModel === 'per_day') return " / 📅"
    return " / 👤"
  }

  // Calculate Totals using Tiered Pricing if available
  const totalDays = (() => {
    if (!isDateRange) return 1;
    if (!dateRange?.from) return 0;
    const endDate = dateRange.to || dateRange.from;
    return differenceInDays(endDate, dateRange.from) + 1;
  })();

  const guestCount = guests
  const chargesPerGuest = pricingModel === 'per_person'
  const standardTotal = chargesPerGuest ? effectivePriceUsd * guestCount : effectivePriceUsd
  const matchingTierPrice = getMatchingTierPrice(guestCount, pricingTiers)

  let actualTotal = 0
  if (matchingTierPrice !== null) {
    actualTotal = matchingTierPrice
  } else if (pricingModel === 'flat_rate' || pricingModel === 'per_day') {
    actualTotal = effectivePriceUsd
  } else {
    actualTotal = standardTotal
  }

  const dayMultiplier = chargesByDay(pricingModel, categoryType, bookingType)
    ? Math.max(1, totalDays)
    : 1
  const standardTotalForStay = standardTotal * dayMultiplier
  actualTotal = actualTotal * dayMultiplier

  // Option extras: per person on per-person tours; once on flat-rate / per-day (whole car or group)
  if (selectedOption && tourOptions) {
    const opt = tourOptions.find(o => o.title === selectedOption)
    if (opt) {
      const optionGuestMultiplier = chargesPerGuest ? guests : 1
      const optionModifier = opt.price_modifier * optionGuestMultiplier * dayMultiplier
      actualTotal += optionModifier
    }
  }

  const quotedTotal = acceptedOffer ? Number(acceptedOffer.offer_amount) : actualTotal
  const totalUsd = quotedTotal
  const groupSavings = !acceptedOffer && matchingTierPrice !== null ? standardTotalForStay - (matchingTierPrice * dayMultiplier) : 0
  const showGroupSavings = groupSavings > 0.009

  let totalLkr = totalUsd * (priceUsd > 0 ? (priceLkrApprox / priceUsd) : 300);

  const selectedDateForPolicy = isDateRange ? dateRange?.from : (date ? parse(date, 'yyyy-MM-dd', new Date()) : null);
  const cancellationPolicy = selectedDateForPolicy ? getCancellationPolicyText(selectedDateForPolicy, cancellationTierData || null) : null;

  const handleStripeCheckout = async () => {
    const isMulti = isDateRange;
    const finalDate = isMulti ? (dateRange?.from ? format(dateRange.from, 'yyyy-MM-dd') : "") : date;
    const resolvedEndDate = isMulti ? (dateRange?.to || dateRange?.from) : undefined;
    const finalEndDate = resolvedEndDate ? format(resolvedEndDate, 'yyyy-MM-dd') : "";

    if (!finalDate || !whatsapp || !touristName || !touristEmail || (isMulti && !finalEndDate)) return

    setStep("processing")

    try {
      const res = await fetch('/api/stripe/checkout-session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          activityId,
          title,
          priceUsd,
          date: finalDate,
          endDate: finalEndDate,
          bookingType,
          pricingModel: matchingTierPrice !== null ? 'flat_rate' : pricingModel,
          guests,
          whatsapp,
          touristName,
          touristEmail,
          selectedOption,
          totalUsd,
          pickupLocation,
          specialRequests: [
            acceptedOffer ? `Accepted offer ${acceptedOffer.id}` : "",
            partyNote({ guests, children: Math.min(childrenCount, Math.max(0, guests - 1)), infants: infantCount }),
            specialRequests,
          ].filter(Boolean).join("\n"),
          fromLocation,
          toLocation,
          paymentStrategy: priceUsd === 0 ? 'no_card' : paymentStrategy,
          promoCode: appliedPromo
        })
      })

      const text = await res.text()
      let data;
      try {
        data = JSON.parse(text)
      } catch (e) {
        throw new Error(text || 'Failed to parse server response')
      }

      if (data && data.url) {
        window.location.href = data.url
      } else {
        throw new Error('No checkout URL returned')
      }
    } catch (err: any) {
      console.error(err)
      setStep("details")
      alert(`Checkout failed: ${err.message}`)
    }
  }

  const resetAndClose = () => {
    setIsOpen(false)
    setTimeout(() => {
      setStep("details")
      setDate("")
      setDateRange(undefined)
      setGuests(minGuests)
      setWhatsapp("")
      setPickupLocation("")
      setSpecialRequests("")
      setFromLocation("")
      setToLocation("")
      setPromoInput("")
      setPromoError("")
      setPromoSuccess("")
      setAppliedPromo(null)
      setDiscountUsd(0)
    }, 300)
  }

  return (
    <>
      {/* Sticky Bottom Widget Trigger */}
      <div className="fixed bottom-0 left-0 right-0 p-3 bg-white border-t border-zinc-100 shadow-[0_-4px_20px_-10px_rgba(0,0,0,0.1)] z-40 md:relative md:border border-zinc-200 md:rounded-3xl md:shadow-xl md:p-6 md:bg-white md:z-auto">
        <div className="max-w-md mx-auto flex flex-col items-stretch justify-between md:gap-4">
          {/* Desktop: price + rating */}
          <div className="hidden md:flex items-center justify-between w-full">
            <div className="flex flex-col">
              <div className="flex items-center gap-3">
                {priceUsd === 0 ? (
                  <span className="text-3xl font-black text-emerald-500 tracking-tight uppercase">Free</span>
                ) : (
                  <div className="flex flex-col">
                    {isDealActive && discountPrice ? (
                      <div className="flex items-center gap-1">
                        <span className="text-3xl font-bold text-rose-600 leading-none">{formatUSD(discountPrice)}</span>
                        <span className="text-lg font-medium text-gray-400 line-through leading-none">{formatUSD(priceUsd)}</span>
                        <span className="text-sm font-medium text-zinc-500 leading-none">{getPricingSuffix()}</span>
                      </div>
                    ) : showFromPrice ? (
                      <div className="flex items-baseline gap-1">
                        <span className="text-sm font-medium text-zinc-500 leading-none">From</span>
                        <span className="text-3xl font-bold text-zinc-900 leading-none">{formatUSD(lowestFromTiers)}</span>
                        <span className="text-sm font-medium text-zinc-500 leading-none">{getPricingSuffix()}</span>
                      </div>
                    ) : (
                      <div className="flex items-center gap-1">
                        <span className="text-3xl font-bold text-zinc-900 leading-none">{formatUSD(priceUsd)}</span>
                        <span className="text-sm font-medium text-zinc-500 leading-none">{getPricingSuffix()}</span>
                      </div>
                    )}
                  </div>
                )}

                {paymentStrategy === 'deposit_15' && <span className="inline-flex px-2.5 py-1 rounded-full bg-rose-100 text-rose-700 text-[10px] font-black uppercase tracking-wider">🔥 Pay 15% Today</span>}
                {paymentStrategy === 'manual_hold' && <span className="inline-flex px-2.5 py-1 rounded-full bg-blue-100 text-blue-700 text-[10px] font-black uppercase tracking-wider">🔒 Pay Later</span>}
              </div>
              {isDealActive && dealEndDate && (
                <div className="mt-1">
                  <CountdownTimer targetDate={dealEndDate} />
                </div>
              )}
            </div>
            <div className="flex flex-col items-end">
              {isHiddenGem ? (
                <div className="px-3 py-1 rounded-full bg-rose-50 border border-rose-100 flex items-center shadow-sm">
                  <span className="flex items-center gap-1 text-sm font-bold text-rose-500 tracking-wide">
                    <Gem className="w-4 h-4 text-blue-500 fill-blue-500" />
                    Gem
                  </span>
                </div>
              ) : reviewCount === 0 || !rating ? (
                <div className="flex items-center gap-1 bg-rose-50 px-2 py-0.5 rounded-full border border-rose-100">
                  <span className="text-rose-500">★</span>
                  <span className="font-bold text-rose-500 text-sm">New</span>
                </div>
              ) : (
                <>
                  <div className="flex items-center gap-1">
                    <span className="font-bold">{rating.toFixed(1)}</span>
                    <span className="text-yellow-400">★</span>
                  </div>
                  <a href="#reviews-section" className="text-sm text-zinc-500 hover:text-zinc-800 hover:underline transition-colors cursor-pointer">
                    {reviewCount} {reviewCount === 1 ? 'review' : 'reviews'}
                  </a>
                </>
              )}
            </div>
          </div>

          {/* Mobile: one bar — roomy when only Reserve, compact when Offer is present */}
          <div className={`flex md:hidden items-center w-full ${allowOffers ? "gap-1.5" : "gap-2.5"}`}>
            <div className="flex flex-col min-w-0 shrink-0">
              {priceUsd === 0 ? (
                <span className={`${allowOffers ? "text-base" : "text-xl"} font-black text-emerald-500 tracking-tight uppercase`}>Free</span>
              ) : isDealActive && discountPrice ? (
                <div className="flex items-center gap-0.5">
                  <span className={`${allowOffers ? "text-base" : "text-xl"} font-bold text-rose-600 leading-none`}>{formatUSD(discountPrice)}</span>
                  <span className={`${allowOffers ? "text-[10px]" : "text-xs"} font-medium text-gray-400 line-through leading-none`}>{formatUSD(priceUsd)}</span>
                </div>
              ) : showFromPrice ? (
                <div className="flex items-baseline gap-0.5">
                  <span className={`${allowOffers ? "text-[9px]" : "text-[11px]"} font-medium text-zinc-500`}>From</span>
                  <span className={`${allowOffers ? "text-base" : "text-xl"} font-bold text-zinc-900 leading-none`}>{formatUSD(lowestFromTiers)}</span>
                </div>
              ) : (
                <span className={`${allowOffers ? "text-base" : "text-xl"} font-bold text-zinc-900 leading-none`}>{formatUSD(priceUsd)}</span>
              )}
              {cancellationTierData && (
                <div className="leading-none mt-0.5">
                  {cancellationTierData.id !== 'NON_REFUNDABLE' && cancellationTierData.refund_percentage === 100 ? (
                    <span className={`${allowOffers ? "text-[9px]" : "text-[10px]"} font-bold text-green-600`}>Free cancel</span>
                  ) : cancellationTierData.id !== 'NON_REFUNDABLE' && cancellationTierData.refund_percentage > 0 ? (
                    <span className={`${allowOffers ? "text-[9px]" : "text-[10px]"} font-bold text-green-600`}>Partial refund</span>
                  ) : (
                    <span className={`${allowOffers ? "text-[9px]" : "text-[10px]"} font-medium text-zinc-400`}>Non-refundable</span>
                  )}
                </div>
              )}
            </div>
            <a
              href={`https://wa.me/447342573235?text=${encodeURIComponent('Hi Islandfull, I have a question about the ' + title)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="relative shrink-0 active:scale-95 transition-transform"
              aria-label="Chat on WhatsApp"
            >
              {hostAvatar ? (
                <img src={hostAvatar} alt={hostName || "Host"} className={`${allowOffers ? "w-8 h-8" : "w-10 h-10"} rounded-full object-cover ring-1 ring-zinc-200`} />
              ) : (
                <div className={`${allowOffers ? "w-8 h-8 text-xs" : "w-10 h-10 text-sm"} rounded-full bg-zinc-200 flex items-center justify-center font-bold text-zinc-500`}>{hostName?.charAt(0) || 'H'}</div>
              )}
              <span className={`absolute -top-0.5 -right-0.5 flex ${allowOffers ? "h-2.5 w-2.5" : "h-3 w-3"}`}><span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span><span className={`relative inline-flex rounded-full ${allowOffers ? "h-2.5 w-2.5" : "h-3 w-3"} bg-green-500 border border-white`}></span></span>
            </a>
            <FavoriteButton activityId={activityId} variant="inline" className={`${allowOffers ? "w-8 h-8" : "w-10 h-10"} shadow-none`} />
            <div className={`flex flex-1 min-w-0 items-center ${allowOffers ? "gap-1.5" : "gap-2"}`}>
              {allowOffers && (
                <button
                  type="button"
                  onClick={() => setOfferOpen(true)}
                  className="flex-1 h-10 px-1.5 rounded-xl bg-[#FFC72C] hover:bg-[#f0b820] text-zinc-900 text-[11px] font-bold shadow-md shadow-[#FFC72C]/40 border-0 active:scale-[0.98]"
                >
                  Make Offer
                </button>
              )}
              <button
                type="button"
                onClick={() => setIsOpen(true)}
                className={allowOffers
                  ? "flex-1 h-10 px-1.5 rounded-xl bg-rose-500 text-white text-[11px] font-bold shadow-md shadow-rose-500/25 active:scale-[0.98]"
                  : "flex-1 h-12 px-4 rounded-xl bg-rose-500 text-white text-sm font-bold shadow-lg shadow-rose-500/25 active:scale-[0.98]"}
              >
                Reserve Now
              </button>
            </div>
          </div>

          {/* Desktop Only: Inline Calendar */}
          {lockedDate ? (
            <div className="hidden md:block border-t border-zinc-100 pt-4 mt-2 text-sm text-zinc-600">
              <p className="font-bold text-zinc-900">This night only</p>
              <p className="mt-1">{format(parse(lockedDate, "yyyy-MM-dd", new Date()), "EEEE d MMMM yyyy")}</p>
            </div>
          ) : (
          <div className="hidden md:flex justify-center border-t border-zinc-100 pt-4 mt-2">
            {isDateRange ? (
              <DayPicker
                className="mx-auto w-full max-w-[300px] flex justify-center"
                mode="range"
                selected={dateRange}
                onSelect={setDateRange}
                disabled={(d) => {
                  const minDate = addDays(startOfToday(), minNoticeDays > 0 ? minNoticeDays + 1 : 0);
                  if (isBefore(d, minDate)) return true;
                  const dateString = format(d, 'yyyy-MM-dd');
                  return blackoutDates.includes(dateString);
                }}
                modifiersClassNames={{
                  selected: 'bg-rose-500 text-white font-bold hover:bg-rose-600',
                  today: 'text-rose-500 font-bold',
                  range_start: 'bg-rose-500 text-white font-bold rounded-l-md rounded-r-none',
                  range_end: 'bg-rose-500 text-white font-bold rounded-r-md rounded-l-none',
                  range_middle: 'bg-rose-100 text-rose-900 rounded-none hover:bg-rose-200'
                }}
              />
            ) : (
              <DayPicker
                className="mx-auto w-full max-w-[300px] flex justify-center"
                mode="single"
                selected={date ? parse(date, 'yyyy-MM-dd', new Date()) : undefined}
                defaultMonth={date ? parse(date, 'yyyy-MM-dd', new Date()) : undefined}
                onSelect={(d) => setDate(d ? format(d, 'yyyy-MM-dd') : "")}
                disabled={(d) => {
                  const minDate = addDays(startOfToday(), minNoticeDays > 0 ? minNoticeDays + 1 : 0);
                  if (isBefore(d, minDate)) return true;
                  const dateString = format(d, 'yyyy-MM-dd');
                  return blackoutDates.includes(dateString);
                }}
                modifiersClassNames={{
                  selected: 'bg-rose-500 text-white font-bold hover:bg-rose-600',
                  today: 'text-rose-500 font-bold'
                }}
              />
            )}
          </div>
          )}

          <div className="hidden md:flex items-center gap-2 mt-4 w-full">
            {allowOffers && (
              <Button
                type="button"
                variant="outline"
                onClick={() => setOfferOpen(true)}
                disabled={isDateRange ? !dateRange?.from : !date}
                className="flex-1 h-[52px] rounded-xl font-bold text-base bg-[#FFC72C] hover:bg-[#f0b820] text-zinc-900 border-0 shadow-md shadow-[#FFC72C]/40"
              >
                Make an Offer
              </Button>
            )}
            <Button onClick={() => setIsOpen(true)} disabled={isDateRange ? !dateRange?.from : !date} className={`h-[52px] shadow-lg shadow-rose-500/20 text-base font-bold ${allowOffers ? "flex-1" : "w-full"}`}>
              Reserve Now
            </Button>
          </div>
          <a
            href={`https://wa.me/447342573235?text=${encodeURIComponent('Hi Islandfull, I have a question about the ' + title)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="hidden md:flex items-center justify-center gap-2.5 h-12 text-sm font-semibold text-zinc-700 hover:text-zinc-900 transition"
          >
            <span className="relative shrink-0">
              {hostAvatar ? (
                <img src={hostAvatar} alt={hostName || "Host"} className="w-10 h-10 rounded-full object-cover shadow-sm" />
              ) : (
                <div className="w-10 h-10 rounded-full bg-zinc-200 flex items-center justify-center text-sm font-bold text-zinc-500 shadow-sm">{hostName?.charAt(0) || 'H'}</div>
              )}
              <span className="absolute -top-0.5 -right-0.5 flex h-3.5 w-3.5"><span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span><span className="relative inline-flex rounded-full h-3.5 w-3.5 bg-green-500 border-2 border-white"></span></span>
            </span>
            Chat Now
          </a>

          <p className="hidden md:block text-center text-sm font-medium text-zinc-400 mt-1">
            {priceUsd === 0 ? "Complete Reservation" :
              paymentStrategy === 'no_card' ? "Reserve now, no credit card." :
                paymentStrategy === 'deposit_15' ? "Pay 15% now, rest in cash to your guide." :
                  paymentStrategy === 'manual_hold' ? "Zero charge today. Card held for 24 hours." :
                    "Secure checkout with Stripe."}
          </p>

        </div>
      </div>

      {mounted && createPortal(
        <>
          {/* Drawer Overlay */}
          {isOpen && (
            <div
              className="fixed inset-0 bg-zinc-900/60 backdrop-blur-sm z-[99999] transition-opacity pointer-events-auto"
              onClick={resetAndClose}
            />
          )}

          {/* Mobile Drawer (Bottom on mobile, Center modal on desktop) */}
          <div
            className={`flex flex-col fixed inset-x-0 bottom-0 z-[99999] max-h-[90dvh] bg-white overflow-hidden rounded-t-xl md:w-full md:max-w-lg md:top-1/2 md:-translate-y-1/2 md:left-1/2 md:-translate-x-1/2 md:bottom-auto md:rounded-2xl shadow-2xl transition-transform duration-300 ${isOpen ? "translate-y-0" : "translate-y-full md:translate-y-[150%]"}`}
          >
            <SheetGreetingHeader
              title={acceptedOffer ? "Make payment" : "Complete reservation"}
              subtitle={title}
              onClose={resetAndClose}
              firstName={isSignedIn ? firstName || "there" : null}
              imageUrl={user?.imageUrl}
            />

            <div className="flex-1 overflow-y-auto p-4 space-y-2">

              {step === "details" && (
                <div className="space-y-2">
                  {acceptedOffer && (
                    <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-2.5 text-sm font-medium text-emerald-800">
                      Paying your accepted offer of {formatUSD(Number(acceptedOffer.offer_amount))}. Dates and guests are locked.
                    </div>
                  )}
                  <div className="space-y-2">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <div className="space-y-1 col-span-1 md:col-span-2">
                        <label className="text-xs font-bold text-zinc-800 flex items-center gap-1.5 uppercase tracking-wide">
                          <CalendarDays className="w-3.5 h-3.5 text-rose-500" />
                          {lockedDate ? "Event date" : "Travel Date"}
                        </label>
                        {/* Desktop View: Static Readonly Date */}
                        <div className={`${acceptedOffer || lockedDate ? "flex" : "hidden md:flex"} w-full h-10 px-4 rounded-xl border border-zinc-200 bg-zinc-50 items-center justify-between cursor-not-allowed`}>
                          <span className="font-medium text-sm text-zinc-900">
                            {isDateRange
                              ? (dateRange?.from && dateRange?.to ? formatDateRangeWithDays(dateRange.from, dateRange.to, "PP") : "No dates selected")
                              : (date ? format(parse(date, 'yyyy-MM-dd', new Date()), 'PP') : "No date selected")}
                          </span>
                          <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                        </div>

                        {/* Mobile View: Interactive Popover Calendar */}
                        <div className={acceptedOffer || lockedDate ? "hidden" : "md:hidden"}>
                          <Popover.Root>
                            <Popover.Trigger asChild>
                              <button
                                type="button"
                                className="w-full h-10 px-4 rounded-xl border border-zinc-200 focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20 outline-none transition-all font-medium text-sm text-zinc-900 bg-white flex items-center justify-between"
                              >
                                {isDateRange
                                  ? (dateRange?.from && dateRange?.to ? formatDateRangeWithDays(dateRange.from, dateRange.to, "MMM d") : <span className="text-zinc-400">Select dates</span>)
                                  : (date ? format(parse(date, 'yyyy-MM-dd', new Date()), 'PP') : <span className="text-zinc-400">Select date</span>)}
                                <CalendarDays className="w-4 h-4 text-zinc-400" />
                              </button>
                            </Popover.Trigger>
                            <Popover.Portal>
                              <Popover.Content align="center" className="z-[999999] bg-white rounded-xl shadow-lg border border-zinc-200 p-3 outline-none w-[calc(100vw-2rem)] md:w-auto flex justify-center">
                                {isDateRange ? (
                                  <DayPicker
                                    className="mx-auto w-full max-w-[300px] flex justify-center"
                                    mode="range"
                                    selected={dateRange}
                                    onSelect={setDateRange}
                                    disabled={(d) => {
                                      const minDate = addDays(startOfToday(), minNoticeDays > 0 ? minNoticeDays + 1 : 0);
                                      if (isBefore(d, minDate)) return true;
                                      const dateString = format(d, 'yyyy-MM-dd');
                                      return blackoutDates.includes(dateString);
                                    }}
                                    modifiersClassNames={{
                                      selected: 'bg-rose-500 text-white font-bold hover:bg-rose-600',
                                      today: 'text-rose-500 font-bold',
                                      range_start: 'bg-rose-500 text-white font-bold rounded-l-md rounded-r-none',
                                      range_end: 'bg-rose-500 text-white font-bold rounded-r-md rounded-l-none',
                                      range_middle: 'bg-rose-100 text-rose-900 rounded-none hover:bg-rose-200'
                                    }}
                                  />
                                ) : (
                                  <DayPicker
                                    className="mx-auto w-full max-w-[300px] flex justify-center"
                                    mode="single"
                                    selected={date ? parse(date, 'yyyy-MM-dd', new Date()) : undefined}
                                    onSelect={(d) => setDate(d ? format(d, 'yyyy-MM-dd') : "")}
                                    disabled={(d) => {
                                      const minDate = addDays(startOfToday(), minNoticeDays > 0 ? minNoticeDays + 1 : 0);
                                      if (isBefore(d, minDate)) return true;
                                      const dateString = format(d, 'yyyy-MM-dd');
                                      return blackoutDates.includes(dateString);
                                    }}
                                    modifiersClassNames={{
                                      selected: 'bg-rose-500 text-white font-bold hover:bg-rose-600',
                                      today: 'text-rose-500 font-bold'
                                    }}
                                  />
                                )}
                              </Popover.Content>
                            </Popover.Portal>
                          </Popover.Root>
                        </div>
                      </div>

                      {bookingType === 'point_to_point' && (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 col-span-1 md:col-span-2">
                          <div className="space-y-1">
                            <label className="text-xs font-bold text-zinc-800 flex items-center gap-1.5 uppercase tracking-wide">
                              <MapPin className="w-3.5 h-3.5 text-rose-500" />
                              From Location
                            </label>
                            <input
                              type="text"
                              value={fromLocation}
                              onChange={(e) => setFromLocation(e.target.value)}
                              placeholder="e.g. Colombo Airport"
                              className="w-full h-10 px-4 rounded-xl border border-zinc-200 focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20 outline-none transition-all font-medium text-sm text-zinc-900"
                              required
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="text-xs font-bold text-zinc-800 flex items-center gap-1.5 uppercase tracking-wide">
                              <MapPin className="w-3.5 h-3.5 text-rose-500" />
                              To Location
                            </label>
                            <input
                              type="text"
                              value={toLocation}
                              onChange={(e) => setToLocation(e.target.value)}
                              placeholder="e.g. Ella Hotel"
                              className="w-full h-10 px-4 rounded-xl border border-zinc-200 focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20 outline-none transition-all font-medium text-sm text-zinc-900"
                              required
                            />
                          </div>
                        </div>
                      )}

                      {tourOptions && tourOptions.length > 0 && (
                        <div className="space-y-1 col-span-1 md:col-span-2">
                          <label className="text-xs font-bold text-zinc-800 flex items-center gap-1.5 uppercase tracking-wide">
                            Timeslot / Package
                          </label>
                          <select
                            value={selectedOption}
                            onChange={(e) => setSelectedOption(e.target.value)}
                            className="w-full h-10 px-4 rounded-xl border border-zinc-200 focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20 outline-none transition-all font-medium text-sm text-zinc-900 bg-white"
                            required
                          >
                            {tourOptions.map((opt, idx) => (
                              <option key={idx} value={opt.title}>
                                {opt.title} {opt.price_modifier > 0 ? (chargesPerGuest ? `(+$${opt.price_modifier} pp)` : `(+$${opt.price_modifier})`) : ""}
                              </option>
                            ))}
                          </select>
                        </div>
                      )}

                      <div className={`grid gap-3 col-span-1 md:col-span-2 ${isSignedIn ? "" : "grid-cols-[115px_1fr]"}`}>
                        <div className="space-y-1">
                          <label className="text-xs font-bold text-zinc-800 flex items-center gap-1.5 uppercase tracking-wide">
                            <Users className="w-3.5 h-3.5 text-rose-500" />
                            {bookingType === 'multi_day' && pricingModel !== 'per_day'
                              ? 'Quantity'
                              : pricingModel === 'per_day'
                                ? 'Passengers'
                                : 'Guests'}
                          </label>
                          <div className="flex items-center gap-2 p-1 bg-zinc-50 rounded-xl border border-zinc-200 w-fit h-10">
                            <button
                              onClick={(e) => { e.preventDefault(); setGuests(Math.max(minGuests, guests - 1)); }}
                              className="w-8 h-8 rounded-lg bg-white shadow-sm border border-zinc-100 flex items-center justify-center text-zinc-900 font-medium active:scale-95 transition-all disabled:opacity-50"
                              disabled={!!acceptedOffer || guests <= minGuests}
                            >
                              -
                            </button>
                            <span className="w-8 text-center font-bold text-base">{guests}</span>
                            <button
                              onClick={(e) => { e.preventDefault(); setGuests(Math.min(maxCapacity, guests + 1)); }}
                              className="w-8 h-8 rounded-lg bg-white shadow-sm border border-zinc-100 flex items-center justify-center text-zinc-900 font-medium active:scale-95 transition-all disabled:opacity-50"
                              disabled={!!acceptedOffer || guests >= maxCapacity}
                            >
                              +
                            </button>
                          </div>
                          {(childrenCount > 0 || infantCount > 0) && (
                            <p className="text-[11px] leading-snug text-zinc-500 max-w-[16rem]">
                              {partyNote({
                                guests,
                                children: Math.min(childrenCount, Math.max(0, guests - 1)),
                                infants: infantCount,
                              })}
                            </p>
                          )}
                        </div>

                        {!isSignedIn && (
                        <div className="space-y-1">
                          <label className="text-xs font-bold text-zinc-800 flex items-center gap-1.5 uppercase tracking-wide">
                            Full Name
                          </label>
                          <input
                            type="text"
                            value={touristName}
                            onChange={(e) => setTouristName(e.target.value)}
                            placeholder="John Doe"
                            className="w-full h-10 px-4 rounded-xl border border-zinc-200 focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20 outline-none transition-all font-medium text-sm text-zinc-900"
                            required
                          />
                        </div>
                        )}
                      </div>
                    </div>

                    <div className={`grid gap-3 ${isSignedIn ? "grid-cols-1" : "grid-cols-2"}`}>
                      {!isSignedIn && (
                      <div className="space-y-1">
                        <label className="text-xs font-bold text-zinc-800 flex items-center gap-1.5 uppercase tracking-wide">
                          Email Address
                        </label>
                        <input
                          type="email"
                          value={touristEmail}
                          onChange={(e) => setTouristEmail(e.target.value)}
                          placeholder="john@example.com"
                          className="w-full h-10 px-4 rounded-xl border border-zinc-200 focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20 outline-none transition-all font-medium text-sm text-zinc-900"
                          required
                        />
                      </div>
                      )}

                      <div className="space-y-1">
                        <label className="text-xs font-bold text-zinc-800 flex items-center gap-1.5 uppercase tracking-wide">
                          <Phone className="w-3.5 h-3.5 text-rose-500" />
                          Phone Number
                        </label>
                        <input
                          type="tel"
                          value={whatsapp}
                          onChange={(e) => setWhatsapp(e.target.value)}
                          placeholder="+1 (555) 000-0000"
                          className="w-full h-10 px-4 rounded-xl border border-zinc-200 focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20 outline-none transition-all font-medium text-sm text-zinc-900"
                          required
                        />
                      </div>
                    </div>

                    {hasPickup && (
                      <div className="space-y-1">
                        <label className="text-xs font-bold text-zinc-800 flex items-center gap-1.5 uppercase tracking-wide">
                          <MapPin className="w-3.5 h-3.5 text-rose-500" />
                          Pickup Hotel / Location (Optional)
                        </label>
                        <input
                          type="text"
                          value={pickupLocation}
                          onChange={(e) => setPickupLocation(e.target.value)}
                          placeholder="e.g. Hotel name, Address or Landmark"
                          className="w-full h-10 px-4 rounded-xl border border-zinc-200 focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20 outline-none transition-all font-medium text-sm text-zinc-900"
                        />
                        <p className="text-[0.8rem] text-zinc-500 font-medium leading-relaxed">
                          If your activity includes pickup, please provide your hotel name or specific location. We will confirm details via WhatsApp.
                        </p>
                      </div>
                    )}

                    <div className="space-y-1">
                      <label className="text-xs font-bold text-zinc-800 flex items-center gap-1.5 uppercase tracking-wide">
                        <FileText className="w-3.5 h-3.5 text-rose-500" />
                        Special Requests / Notes (Optional)
                      </label>
                      <textarea
                        value={specialRequests}
                        onChange={(e) => setSpecialRequests(e.target.value)}
                        rows={2}
                        className="w-full h-auto p-3 rounded-xl border border-zinc-200 focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20 outline-none transition-all font-medium text-sm text-zinc-900 resize-none"
                      />
                    </div>
                  </div>

                  {priceUsd > 0 && (
                    <div className="space-y-3 mt-4">
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={promoInput}
                          onChange={(e) => {
                            setPromoInput(e.target.value.toUpperCase())
                            setPromoError("")
                            setPromoSuccess("")
                          }}
                          placeholder="Have a promo code?"
                          className="flex-1 h-10 px-4 rounded-xl border border-zinc-200 focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20 outline-none font-medium text-sm text-zinc-900 uppercase placeholder:normal-case"
                          disabled={!!appliedPromo}
                        />
                        {appliedPromo ? (
                          <Button
                            type="button"
                            variant="outline"
                            className="h-10 text-rose-500 hover:text-rose-600 hover:bg-rose-50 border-rose-200"
                            onClick={() => {
                              setAppliedPromo(null)
                              setDiscountUsd(0)
                              setPromoInput("")
                              setPromoSuccess("")
                            }}
                          >
                            Remove
                          </Button>
                        ) : (
                          <Button
                            type="button"
                            variant="outline"
                            className="h-10"
                            disabled={!promoInput || isApplyingPromo}
                            onClick={async (e) => {
                              e.preventDefault()
                              setIsApplyingPromo(true)
                              setPromoError("")
                              setPromoSuccess("")
                              try {
                                const res = await validatePromoCode(promoInput, totalUsd)
                                if (res.success) {
                                  setAppliedPromo(res.code || null)
                                  setDiscountUsd(res.discountAmountUsd || 0)
                                  setPromoSuccess(`-$${res.discountAmountUsd || 0} discount applied!`)
                                } else {
                                  setPromoError(res.error || "Failed to apply promo")
                                }
                              } catch (err: any) {
                                setPromoError("Failed to validate promo code.")
                              }
                              setIsApplyingPromo(false)
                            }}
                          >
                            {isApplyingPromo ? "..." : "Apply"}
                          </Button>
                        )}
                      </div>
                      {promoError && <p className="text-xs text-rose-500 font-bold">{promoError}</p>}
                      {promoSuccess && <p className="text-xs text-emerald-500 font-bold">{promoSuccess}</p>}
                    </div>
                  )}

                </div>
              )}

              {step === "processing" && (
                <div className="flex flex-col items-center justify-center py-16 space-y-8">
                  <div className="w-20 h-20 border-4 border-rose-100 border-t-rose-500 rounded-full animate-spin"></div>
                  <div className="text-center">
                    <h3 className="text-2xl font-bold text-zinc-900 mb-2">Secure Checkout</h3>
                    <p className="text-zinc-500 font-medium">Connecting to Stripe securely...</p>
                  </div>
                </div>
              )}

              {step === "success" && (
                <div className="flex flex-col items-center text-center py-12 space-y-8">
                  <div className="w-24 h-24 bg-rose-50 rounded-full flex items-center justify-center mb-2">
                    <CheckCircle2 className="w-12 h-12 text-rose-500" />
                  </div>
                  <div>
                    <h3 className="text-3xl font-bold text-zinc-900 mb-3 tracking-tight">Confirmed!</h3>
                    <p className="text-zinc-500 mb-8 font-medium px-4">
                      Your reservation is locked in. We've sent the details to your WhatsApp.
                    </p>
                    <div className="bg-zinc-50 rounded-3xl p-6 w-full max-w-sm mx-auto text-left space-y-4 border border-zinc-100">
                      <div className="flex justify-between">
                        <span className="text-zinc-500 font-medium">Booking ID</span>
                        <span className="font-bold text-zinc-900">#IF-{Math.floor(Math.random() * 10000)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-zinc-500 font-medium">Date</span>
                        <span className="font-bold text-zinc-900">{date}</span>
                      </div>
                      {selectedOption && (
                        <div className="flex justify-between">
                          <span className="text-zinc-500 font-medium">Option</span>
                          <span className="font-bold text-zinc-900">{selectedOption}</span>
                        </div>
                      )}
                      {bookingType === 'point_to_point' && (
                        <>
                          <div className="flex justify-between">
                            <span className="text-zinc-500 font-medium">From</span>
                            <span className="font-bold text-zinc-900">{fromLocation}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-zinc-500 font-medium">To</span>
                            <span className="font-bold text-zinc-900">{toLocation}</span>
                          </div>
                        </>
                      )}
                      <div className="flex justify-between">
                        <span className="text-zinc-500 font-medium">Guests</span>
                        <span className="font-bold text-zinc-900">{guests}</span>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Sticky Footer */}
            <div className="shrink-0 p-4 border-t border-gray-100 bg-white flex flex-col gap-3 pb-safe">
              {step === "details" && priceUsd > 0 && (
                <div className="space-y-2">
                  {showGroupSavings && (
                    <div className="rounded-full border border-emerald-200 bg-emerald-50 px-4 py-2 text-center text-sm font-semibold text-emerald-700">
                      🎉 Group rate unlocked! You save {formatUSD(groupSavings)}.
                    </div>
                  )}
                  <div className="bg-zinc-50 py-2 px-4 rounded-2xl border border-zinc-100">
                    {discountUsd > 0 && (
                      <div className="flex justify-between items-center mb-1">
                        <span className="text-emerald-600 font-bold">Promo Discount</span>
                        <span className="font-bold text-lg text-emerald-600">-{formatUSD(discountUsd)}</span>
                      </div>
                    )}
                    {showGroupSavings && (
                      <div className="flex justify-between items-center mb-1">
                        <span className="text-zinc-400 font-medium line-through">Standard total</span>
                        <span className="font-medium text-zinc-400 line-through">{formatUSD(standardTotalForStay)}</span>
                      </div>
                    )}
                    <div className="flex justify-between items-center">
                      <span className="text-zinc-800 font-bold">
                        Total (USD){isDateRange && totalDays > 0 ? ` · ${dayCountLabel(totalDays)}` : ""}
                      </span>
                      <span className="font-bold text-lg text-zinc-900">{formatUSD(Math.max(0, quotedTotal - discountUsd))}</span>
                    </div>
                    <div className="flex justify-between items-center mt-0.5">
                      <span className="text-zinc-500 text-xs">≈ {formatLKR(Math.max(0, totalLkr - (discountUsd * (priceUsd > 0 ? priceLkrApprox / priceUsd : 300))))} LKR</span>
                      {paymentStrategy === 'deposit_15' && (
                        <span className="text-emerald-600 text-xs font-bold">15% Deposit Today</span>
                      )}
                    </div>
                  </div>
                </div>
              )}
              {step === "details" && (
                <div className="flex flex-col-reverse md:flex-row gap-4 items-center justify-between">
                  {cancellationPolicy && (
                    <p className="text-xs text-center md:text-left text-green-600 w-full">
                      {cancellationPolicy}
                    </p>
                  )}
                  <Button
                    onClick={(e) => { e.preventDefault(); handleStripeCheckout(); }}
                    disabled={(isDateRange ? !dateRange?.from : !date) || !whatsapp || !touristName || !touristEmail}
                    className={`w-full md:w-auto shrink-0 px-6 py-3 text-lg font-bold rounded-xl transition-all ${
                      acceptedOffer
                        ? "bg-[#22c55e] hover:bg-[#16a34a] text-white shadow-xl shadow-emerald-500/25"
                        : "shadow-xl shadow-rose-500/20"
                    }`}
                  >
                    {acceptedOffer
                      ? "Make payment"
                      : priceUsd === 0
                      ? "Complete Reservation"
                      : paymentStrategy === 'no_card' || paymentStrategy === 'manual_hold'
                        ? "Confirm Reservation"
                        : paymentStrategy === 'deposit_15'
                          ? "Proceed to Deposit"
                          : "Proceed to Payment"}
                  </Button>
                </div>
              )}
              {step === "success" && (
                <Button onClick={resetAndClose} className="w-full h-14 rounded-xl font-bold text-lg" variant="outline">
                  Back to Activity
                </Button>
              )}
            </div>
          </div>
        </>,
        document.body
      )}
      <MakeAnOfferModal
        open={offerOpen}
        onClose={() => setOfferOpen(false)}
        activityId={activityId}
        title={title}
        listPrice={effectivePriceUsd}
        minGuests={minGuests}
        maxGuests={maxCapacity}
        bookingType={bookingType}
        pricingModel={pricingModel}
        categoryType={categoryType}
        minNoticeDays={minNoticeDays}
        blackoutDates={blackoutDates}
        selectedDate={date}
        selectedGuests={guests}
        selectedRange={dateRange}
        tourOptions={tourOptions}
        selectedOption={selectedOption}
      />
    </>
  )
}
