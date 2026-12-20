"use client"

import { Suspense, useEffect, useState, type MouseEvent } from "react"
import Link from "next/link"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { markHomeArriveTop } from "@/lib/home-scroll"
import { publicVertical } from "@/lib/homepage-feed"
import { listingsHref, verticalFromLocation } from "@/lib/listing-path"
import { useHomeBrowseStore } from "@/store/useHomeBrowseStore"
import { useExploreMapStore } from "@/store/useExploreMapStore"
import { useMobileChromeStore } from "@/store/useMobileChromeStore"
import { useSyncMobileChrome } from "@/hooks/useSyncMobileChrome"
import { HOTELS_PUBLIC } from "@/lib/feature-flags"

const ICON_V = "20261019b"

const ALL_VERTICALS = [
  { id: "tour", label: "Tours", src: `/images/icons/tour-icon.jpg?v=${ICON_V}` },
  { id: "transport", label: "Transport", src: `/images/icons/Transport-icon.jpg?v=${ICON_V}` },
  { id: "hotel", label: "Hotels", src: `/images/icons/hotel-icon.jpg?v=${ICON_V}` },
] as const

const VERTICALS = HOTELS_PUBLIC ? ALL_VERTICALS : ALL_VERTICALS.filter((item) => item.id !== "hotel")

type VerticalId = (typeof ALL_VERTICALS)[number]["id"]

function isVertical(value: string | null): value is VerticalId {
  return ALL_VERTICALS.some((item) => item.id === value)
}

const tapClass =
  "flex flex-col items-center justify-center gap-0.5 h-16 cursor-pointer touch-manipulation select-none active:scale-[0.88] transition-transform duration-75"

function BarIcon({ src, selected }: { src: string; selected: boolean }) {
  return (
    // Native img so Next/Image does not wrap these JPGs in a square tile.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt=""
      width={72}
      height={72}
      className={`h-9 w-9 bg-transparent object-contain mix-blend-multiply transition-transform duration-150 ${
        selected ? "scale-110" : ""
      }`}
    />
  )
}

export function HomeVerticalBar() {
  return (
    <Suspense fallback={null}>
      <HomeVerticalBarInner />
    </Suspense>
  )
}

function HomeVerticalBarInner() {
  useSyncMobileChrome()
  const chromeHidden = useMobileChromeStore((s) => s.hidden)
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const onHome = pathname === "/" || pathname === "/transport"
  const mapHost = onHome || pathname.startsWith("/events")
  const onExplore = pathname.startsWith("/destinations")
  const onEvents = pathname.startsWith("/events")
  const onMap = pathname.startsWith("/map")
  const urlVertical: VerticalId = verticalFromLocation(pathname, searchParams.get("vertical"))
  const setBrowseVertical = useHomeBrowseStore((s) => s.setVertical)
  const mapOpen = useExploreMapStore((s) => s.open)
  const toggleMap = useExploreMapStore((s) => s.toggle)
  const [active, setActive] = useState<VerticalId>(urlVertical)

  useEffect(() => {
    setActive(urlVertical)
  }, [urlVertical])

  useEffect(() => {
    router.prefetch("/map")
    router.prefetch("/trips")
    router.prefetch("/destinations")
    router.prefetch("/events")
    router.prefetch("/?vertical=tour")
    router.prefetch("/transport")
    if (HOTELS_PUBLIC) router.prefetch("/?vertical=hotel")
    router.prefetch("/transport/plan")
  }, [router])

  function verticalHref(vertical: VerticalId) {
    const params = new URLSearchParams(onHome ? searchParams.toString() : "")
    params.delete("category")
    params.delete("when")
    params.delete("date")
    params.delete("day")
    return listingsHref(
      pathname.startsWith("/events") || pathname.startsWith("/destinations") ? "/" : pathname,
      params,
      { vertical }
    )
  }

  const handleClick = (event: MouseEvent<HTMLAnchorElement>, vertical: VerticalId) => {
    if (onHome && vertical === active) {
      event.preventDefault()
      markHomeArriveTop()
      return
    }

    setActive(vertical)
    setBrowseVertical(publicVertical(vertical))
    markHomeArriveTop()
    useExploreMapStore.getState().setOpen(false)
    useMobileChromeStore.getState().setSearchOpen(false)
  }

  if (mapOpen) return null

  return (
    <nav
      className={`sm:hidden fixed inset-x-0 bottom-0 z-40 border-t border-[#EBEBEB] bg-[#FFFFFF] pb-[env(safe-area-inset-bottom)] transition-transform duration-200 ease-out ${
        chromeHidden ? "translate-y-full pointer-events-none" : "translate-y-0"
      }`}
      aria-label="Browse"
    >
      <div className={HOTELS_PUBLIC ? "grid grid-cols-6" : "grid grid-cols-5"}>
        {VERTICALS.map(({ id, label, src }) => {
          const selected = onHome && active === id
          return (
            <Link
              key={id}
              href={verticalHref(id)}
              prefetch
              scroll={false}
              onClick={(event) => handleClick(event, id)}
              aria-current={selected ? "page" : undefined}
              className={`${tapClass} ${selected ? "text-zinc-900" : "text-zinc-400"}`}
            >
              <BarIcon src={src} selected={selected} />
              <span className={`text-[10px] leading-none tracking-wide ${selected ? "font-bold" : "font-semibold"}`}>
                {label}
              </span>
            </Link>
          )
        })}
        <Link
          href="/events"
          prefetch
          className={`${tapClass} ${onEvents ? "text-zinc-900" : "text-zinc-400"}`}
          aria-current={onEvents ? "page" : undefined}
        >
          <span className={`flex h-9 w-9 items-center justify-center text-xl ${onEvents ? "scale-110" : ""}`}>🎉</span>
          <span className={`text-[10px] leading-none tracking-wide ${onEvents ? "font-bold" : "font-semibold"}`}>
            Events
          </span>
        </Link>
        <Link
          href="/destinations"
          prefetch
          className={`${tapClass} ${onExplore ? "text-zinc-900" : "text-zinc-400"}`}
          aria-current={onExplore ? "page" : undefined}
        >
          <BarIcon src={`/images/icons/Explore-icon.jpg?v=${ICON_V}`} selected={onExplore} />
          <span className={`text-[10px] leading-none tracking-wide ${onExplore ? "font-bold" : "font-semibold"}`}>
            Explore
          </span>
        </Link>
        {mapHost ? (
          <button
            type="button"
            onClick={() => toggleMap()}
            className={`${tapClass} ${mapOpen ? "text-zinc-900" : "text-zinc-400"}`}
            aria-label="Explore map"
            aria-pressed={mapOpen}
          >
            <BarIcon src={`/images/icons/Map-icon.jpg?v=${ICON_V}`} selected={mapOpen} />
            <span className={`text-[10px] leading-none tracking-wide ${mapOpen ? "font-bold" : "font-semibold"}`}>Map</span>
          </button>
        ) : (
          <Link
            href="/map"
            prefetch
            className={`${tapClass} ${onMap ? "text-zinc-900" : "text-zinc-400"}`}
            aria-label="Explore map"
            aria-current={onMap ? "page" : undefined}
          >
            <BarIcon src={`/images/icons/Map-icon.jpg?v=${ICON_V}`} selected={onMap} />
            <span className={`text-[10px] leading-none tracking-wide ${onMap ? "font-bold" : "font-semibold"}`}>Map</span>
          </Link>
        )}
      </div>
    </nav>
  )
}
