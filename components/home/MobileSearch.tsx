"use client"

import { useState, useEffect, useRef, useTransition, type ReactNode, type Ref } from "react"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { Search, MapPin, Loader2, Compass, Hash } from "lucide-react"
import { useDebounce } from "@/hooks/useDebounce"
import { searchLocationsAndTags, type SearchSuggestion } from "@/app/actions/search"
import { parseTourSort } from "@/lib/tour-sort"
import { HomeCategoryChips } from "@/components/home/HomeCategoryChips"
import type { HomepageCategory, HomepageCategoryMap } from "@/lib/homepage-feed"
import { useHomeBrowseStore } from "@/store/useHomeBrowseStore"
import { markHomeListingsPin } from "@/lib/home-scroll"
import { useMobileChromeStore } from "@/store/useMobileChromeStore"
import { listingsHref } from "@/lib/listing-path"
import { readTripSearchFromParams, writeTripSearchToParams } from "@/lib/trip-search"
import { MobileTripChips, MobileTripSheet } from "@/components/home/TripSearchControls"
import { SortMenu } from "@/components/home/SortMenu"
import { ensureTripSearchHydrated, useTripSearchStore } from "@/store/useTripSearchStore"
import { useExploreMapStore } from "@/store/useExploreMapStore"
import { useEventBrowseStore } from "@/store/useEventBrowseStore"

function WhereField({
  location,
  isFetching,
  inputRef,
  onLocation,
  onFocus,
  onBlur,
}: {
  location: string
  isFetching: boolean
  inputRef?: Ref<HTMLInputElement>
  onLocation: (value: string) => void
  onFocus: () => void
  onBlur: () => void
}) {
  return (
    <div className="relative flex min-w-0 flex-1 items-center">
      <input
        ref={inputRef}
        type="search"
        enterKeyHint="search"
        autoComplete="off"
        placeholder="Where to?"
        className="w-full min-w-0 bg-transparent text-sm font-medium text-zinc-900 outline-none placeholder-zinc-400"
        value={location}
        onFocus={onFocus}
        onBlur={onBlur}
        onChange={(e) => onLocation(e.target.value)}
      />
      {isFetching ? <Loader2 className="w-4 h-4 text-zinc-400 animate-spin shrink-0" /> : null}
    </div>
  )
}

function SearchRowActions({ sort, onSort }: { sort: string; onSort: (sort: string) => void }) {
  return (
    <>
      <SortMenu sort={sort} onSort={onSort} size="sm" />
      <button
        type="submit"
        aria-label="Search"
        className="shrink-0 h-8 w-8 rounded-full bg-rose-500 text-white flex items-center justify-center touch-manipulation active:scale-95"
      >
        <Search className="w-4 h-4" />
      </button>
    </>
  )
}

export function MobileSearch({
  dynamicCategories = [],
  categoryMap,
  extraChips,
}: {
  dynamicCategories?: HomepageCategory[]
  categoryMap?: HomepageCategoryMap
  extraChips?: ReactNode
}) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const [, startTransition] = useTransition()
  const hydrateCategories = useHomeBrowseStore((s) => s.hydrateCategories)

  useEffect(() => {
    if (categoryMap) hydrateCategories(categoryMap)
  }, [categoryMap, hydrateCategories])

  const [location, setLocation] = useState(searchParams.get("location") || "")
  const tripDate = useTripSearchStore((s) => s.date)
  const tripGuests = useTripSearchStore((s) => s.guests)
  const tripChildren = useTripSearchStore((s) => s.children)
  const tripInfants = useTripSearchStore((s) => s.infants)
  const hydrateTrip = useTripSearchStore((s) => s.hydrate)

  useEffect(() => {
    ensureTripSearchHydrated()
    const fromUrl = readTripSearchFromParams(searchParams)
    if (fromUrl.date || fromUrl.guests) hydrateTrip(fromUrl)
  }, [searchParams, hydrateTrip])
  const [suggestions, setSuggestions] = useState<SearchSuggestion[]>([])
  const [isDropdownOpen, setIsDropdownOpen] = useState(false)
  const [isFetching, setIsFetching] = useState(false)
  const [isFocused, setIsFocused] = useState(false)
  const mapOpen = useExploreMapStore((s) => s.open)
  const [stuck, setStuck] = useState(false)
  const [atTop, setAtTop] = useState(true)
  const [tripSheet, setTripSheet] = useState<"date" | "guests" | null>(null)
  const stuckRef = useRef(false)
  const atTopRef = useRef(true)
  const slotRef = useRef<HTMLDivElement>(null)
  const chromeHidden = useMobileChromeStore((s) => s.hidden)
  const setStuckChrome = useMobileChromeStore((s) => s.setStuck)
  const lockChrome = useMobileChromeStore((s) => s.lock)
  const unlockChrome = useMobileChromeStore((s) => s.unlock)
  const searchOpen = useMobileChromeStore((s) => s.searchOpen)
  const setSearchOpen = useMobileChromeStore((s) => s.setSearchOpen)
  const searchInputRef = useRef<HTMLInputElement>(null)
  const searchLockRef = useRef(false)
  const focusedRef = useRef(false)
  const blurTimerRef = useRef<number | null>(null)
  const listDrag = useRef({ y: 0, moved: false })

  const debouncedLocation = useDebounce(location, 220)

  function holdSearchLock() {
    if (searchLockRef.current) return
    searchLockRef.current = true
    lockChrome()
  }

  function releaseSearchLock() {
    if (!searchLockRef.current) return
    searchLockRef.current = false
    unlockChrome()
  }

  useEffect(() => {
    return () => releaseSearchLock()
  }, [])

  useEffect(() => {
    if (isFocused) return
    setLocation(searchParams.get("location") || "")
  }, [searchParams, isFocused])

  useEffect(() => {
    if (mapOpen) {
      stuckRef.current = false
      atTopRef.current = true
      setStuck(false)
      setAtTop(true)
      setStuckChrome(false)
      setSearchOpen(false)
      return
    }
    let ticking = false
    const update = () => {
      if (useExploreMapStore.getState().open) return
      if (focusedRef.current) return
      const y = window.scrollY
      const nextAtTop = y <= 16
      const nextStuck = y > 24
      if (atTopRef.current !== nextAtTop) {
        atTopRef.current = nextAtTop
        setAtTop(nextAtTop)
        if (nextAtTop) setSearchOpen(false)
      }
      if (stuckRef.current !== nextStuck) {
        stuckRef.current = nextStuck
        setStuck(nextStuck)
        setStuckChrome(nextStuck)
      }
    }
    const onScroll = () => {
      if (ticking) return
      ticking = true
      requestAnimationFrame(() => {
        ticking = false
        update()
      })
    }
    update()
    window.addEventListener("scroll", onScroll, { passive: true })
    window.addEventListener("resize", onScroll)
    window.addEventListener("islandfull:listings-pin", onScroll)
    return () => {
      window.removeEventListener("scroll", onScroll)
      window.removeEventListener("resize", onScroll)
      window.removeEventListener("islandfull:listings-pin", onScroll)
      setStuckChrome(false)
    }
  }, [mapOpen, setStuckChrome])

  useEffect(() => {
    if (!debouncedLocation || debouncedLocation.length < 2) {
      setSuggestions([])
      setIsDropdownOpen(false)
      setIsFetching(false)
      return
    }
    let cancelled = false
    setIsFetching(true)
    searchLocationsAndTags(debouncedLocation, { eventsOnly: pathname === "/events" }).then((results) => {
      if (cancelled) return
      setSuggestions(results)
      const stillHere = focusedRef.current || document.activeElement === searchInputRef.current
      setIsDropdownOpen(stillHere && results.length > 0)
      setIsFetching(false)
    })
    return () => {
      cancelled = true
    }
  }, [debouncedLocation, pathname])

  function goTo(nextLocation: string) {
    const params = new URLSearchParams(searchParams.toString())
    const value = nextLocation.trim()
    if (value) params.set("location", value)
    else params.delete("location")
    writeTripSearchToParams(params, { date: tripDate, guests: tripGuests, children: tripChildren, infants: tripInfants })
    if (pathname === "/events") {
      useEventBrowseStore.getState().applySearch({
        location: value,
        date: tripDate,
      })
      setIsDropdownOpen(false)
      setIsFocused(false)
      setSearchOpen(false)
      releaseSearchLock()
      return
    }
    if (pathname !== "/events") params.delete("category")
    const sortVal = searchParams.get("sort")
    if (sortVal) params.set("sort", sortVal)
    setIsDropdownOpen(false)
    setIsFocused(false)
    setSearchOpen(false)
    releaseSearchLock()
    markHomeListingsPin()
    startTransition(() => {
      router.push(listingsHref(pathname, params), { scroll: false })
    })
  }

  function handleSearch(e: React.FormEvent) {
    e.preventDefault()
    goTo(location)
  }

  function pickSuggestion(text: string) {
    setLocation(text)
    goTo(text)
  }

  const whereProps = {
    location,
    isFetching,
    inputRef: searchInputRef,
    onLocation: (val: string) => {
      setLocation(val)
      if (val === "" && searchParams.get("location")) goTo("")
    },
    onFocus: () => {
      if (blurTimerRef.current) {
        window.clearTimeout(blurTimerRef.current)
        blurTimerRef.current = null
      }
      focusedRef.current = true
      setIsFocused(true)
      holdSearchLock()
      if (suggestions.length > 0) setIsDropdownOpen(true)
    },
    onBlur: () => {
      blurTimerRef.current = window.setTimeout(() => {
        if (document.activeElement === searchInputRef.current) return
        focusedRef.current = false
        setIsFocused(false)
        releaseSearchLock()
      }, 250)
    },
  }

  const sortValue = parseTourSort(searchParams.get("sort"))
  function onSort(sort: string) {
    const params = new URLSearchParams(searchParams.toString())
    if (!sort || sort === "recommended") params.delete("sort")
    else params.set("sort", sort)
    markHomeListingsPin()
    router.push(listingsHref(pathname, params), { scroll: false })
  }

  useEffect(() => {
    if (!searchOpen || atTop) return
    const id = window.setTimeout(() => searchInputRef.current?.focus(), 40)
    return () => window.clearTimeout(id)
  }, [searchOpen, atTop])

  const showPill = !mapOpen && (atTop || searchOpen || isFocused)

  return (
    <>
      <div
        ref={slotRef}
        data-home-search-card
        className={`sm:hidden ${mapOpen ? "hidden" : "h-[7rem]"}`}
        aria-hidden
      />
      {searchOpen && !atTop ? (
        <button
          type="button"
          aria-label="Close search"
          className="sm:hidden fixed inset-0 z-40 bg-black/25"
          onClick={() => setSearchOpen(false)}
        />
      ) : null}
      <div
        className={`sm:hidden fixed inset-x-0 z-[45] px-4 transition-transform duration-200 ease-out ${
          showPill
            ? atTop
              ? "top-14 translate-y-0 bg-[#F7F7F7] pt-2 pb-1"
              : "top-14 translate-y-0 bg-transparent pt-2 pb-1"
            : "top-14 -translate-y-[7rem] pointer-events-none bg-transparent pt-2 pb-0"
        }`}
      >
        <form
          onSubmit={handleSearch}
          className={`pointer-events-auto bg-white rounded-full ${
            atTop ? "shadow-[0_8px_24px_rgba(15,23,42,0.10)]" : "shadow-[0_8px_28px_rgba(15,23,42,0.18)]"
          }`}
        >
          <div className="flex min-w-0 items-center h-11 overflow-hidden rounded-full border border-zinc-200 pl-3.5 pr-1 gap-1 focus-within:border-rose-400">
            <MapPin className="w-4 h-4 text-zinc-400 shrink-0" />
            <WhereField {...whereProps} />
            <MobileTripChips
              onOpenDate={() => setTripSheet("date")}
              onOpenGuests={() => setTripSheet("guests")}
            />
            <SearchRowActions sort={sortValue} onSort={onSort} />
          </div>
        </form>
        {isDropdownOpen && suggestions.length > 0 ? (
          <ul
            className="pointer-events-auto mt-2 max-h-60 overflow-y-auto overscroll-contain rounded-xl border border-zinc-100 bg-white shadow-xl [touch-action:pan-y] [-webkit-overflow-scrolling:touch]"
            onPointerDown={(event) => {
              listDrag.current = { y: event.clientY, moved: false }
              event.stopPropagation()
            }}
            onPointerMove={(event) => {
              if (Math.abs(event.clientY - listDrag.current.y) > 8) listDrag.current.moved = true
            }}
            onWheel={(event) => event.stopPropagation()}
          >
            {suggestions.map((sug, index) => (
              <li key={`${sug.type}-${sug.text}-${index}`}>
                <button
                  type="button"
                  className="flex w-full items-center gap-2 border-b border-zinc-50 px-4 py-3 text-left text-sm font-medium text-zinc-700 last:border-0"
                  onClick={() => {
                    if (listDrag.current.moved) return
                    pickSuggestion(sug.text)
                  }}
                >
                  {sug.type === "location" && <MapPin className="h-4 w-4 shrink-0 text-zinc-400" />}
                  {sug.type === "title" && <Compass className="h-4 w-4 shrink-0 text-zinc-400" />}
                  {sug.type === "category" && <Hash className="h-4 w-4 shrink-0 text-zinc-400" />}
                  <span className="truncate">{sug.text}</span>
                </button>
              </li>
            ))}
          </ul>
        ) : null}
      </div>

      <div id="home-browse" className={`sm:hidden relative z-10 min-w-0 pt-3 pb-1 ${mapOpen ? "hidden" : ""}`}>
        <div className="min-w-0 px-3">
          {extraChips || <HomeCategoryChips dynamicCategories={dynamicCategories} passive={stuck} />}
        </div>
      </div>
      <MobileTripSheet tab={tripSheet} onClose={() => setTripSheet(null)} />
    </>
  )
}
