"use client"

import Image from "next/image"
import Link from "next/link"
import { useRouter, usePathname, useSearchParams } from "next/navigation"
import { useHeaderStore } from "@/store/useHeaderStore"
import { useState, useEffect, useLayoutEffect, useRef } from "react"
import {
    consumePageReturn,
    isHomeHeaderSuppressed,
    jumpHomeScroll,
    markHomeArriveTop,
    peekHomeReturnHref,
    rememberPathname,
    revealHomeHeader,
    shouldResetHomeToTop,
    suppressHomeHeader,
} from "@/lib/home-scroll"
import { ArrowLeft, ChevronLeft, Search } from "lucide-react"
import { UserNavMenu } from "@/components/layout/UserNavMenu"
import { publicVertical } from "@/lib/homepage-feed"
import { useHomeBrowseStore } from "@/store/useHomeBrowseStore"
import { useExploreMapStore } from "@/store/useExploreMapStore"
import { useMobileChromeStore } from "@/store/useMobileChromeStore"
import { PAGE_SHELL } from "@/lib/page-shell"
import { HOTELS_PUBLIC } from "@/lib/feature-flags"

export default function SiteHeader() {
    const pathname = usePathname()
    const searchParams = useSearchParams()
    const router = useRouter()
    const setBrowseVertical = useHomeBrowseStore((s) => s.setVertical)
    const storeVertical = useHomeBrowseStore((s) => s.vertical)
    const [navHint, setNavHint] = useState<string | null>(null)
    const { useDarkTextDesktop, useDarkTextMobile } = useHeaderStore()
    const exploreMapOpen = useExploreMapStore((s) => s.open)
    const toggleExploreMap = useExploreMapStore((s) => s.toggle)
    const setExploreMapOpen = useExploreMapStore((s) => s.setOpen)

    const [isVisible, setIsVisible] = useState(true)
    const [isScrolled, setIsScrolled] = useState(false)
    const [allowMotion, setAllowMotion] = useState(false)
    const chromeHidden = useMobileChromeStore((s) => s.hidden)
    const setChromeHidden = useMobileChromeStore((s) => s.setHidden)
    const searchOpen = useMobileChromeStore((s) => s.searchOpen)
    const setSearchOpen = useMobileChromeStore((s) => s.setSearchOpen)
    const prevPathname = useRef(pathname)
    rememberPathname(pathname)
    const isListingHome = pathname === "/" || pathname === "/transport" || pathname === "/events"
    const arrivingFromTour = isListingHome && prevPathname.current.startsWith("/activity")
    const hideHomeHeader = arrivingFromTour || (isListingHome && isHomeHeaderSuppressed() && !shouldResetHomeToTop())

    useLayoutEffect(() => {
        const fromActivity = prevPathname.current.startsWith("/activity")
        const wasListingHome = prevPathname.current === "/" || prevPathname.current === "/transport" || prevPathname.current === "/events"
        prevPathname.current = pathname
        setAllowMotion(false)

        if (!isListingHome) {
            setIsVisible(true)
            setIsScrolled(false)
            return
        }

        if (wasListingHome && !fromActivity) {
            const y = typeof window === "undefined" ? 0 : window.scrollY
            setIsVisible(true)
            setIsScrolled(y > 50 || isHomeHeaderSuppressed())
            return
        }

        if (shouldResetHomeToTop()) {
            revealHomeHeader()
            jumpHomeScroll(0)
            setChromeHidden(false)
            setIsVisible(true)
            setIsScrolled(false)
            return
        }

        if (fromActivity || isHomeHeaderSuppressed() || window.scrollY > 50) {
            suppressHomeHeader()
            setChromeHidden(true)
            setIsVisible(false)
            setIsScrolled(true)
            return
        }

        setChromeHidden(false)
        setIsVisible(true)
        setIsScrolled(false)
    }, [pathname, setChromeHidden])

    useEffect(() => {
        setNavHint(null)
        if (pathname === "/transport") setBrowseVertical("transport")
        else if (pathname === "/") setBrowseVertical(publicVertical(searchParams.get("vertical")))
    }, [pathname, searchParams, setBrowseVertical])

    useEffect(() => {
        if (!isListingHome) return
        if (useExploreMapStore.getState().open) setIsVisible(true)
    }, [isListingHome, pathname, exploreMapOpen])

    useEffect(() => {
        if (!isListingHome) setExploreMapOpen(false)
    }, [isListingHome, setExploreMapOpen])

    // Do not render the main site header on host or admin portals
    if (pathname?.startsWith('/host') || pathname?.startsWith('/admin')) {
        return null
    }

    const isHomePage = pathname === '/' || pathname === '/transport' || pathname === '/events'
    const isHotelPage = pathname?.startsWith('/hotel')
    const isActivityPage = pathname?.startsWith('/activity') || isHotelPage
    const isDestinationsPage = pathname?.startsWith('/destinations')
    const isTripsPage = pathname?.startsWith('/trips')
    const isTransportPage = Boolean(pathname?.startsWith('/transport/'))

    const isMapPage = pathname === '/map'
    const isSupportPage = [
        '/help',
        '/cancellation-policy',
        '/contact',
        '/legal',
        '/list-your-tour',
    ].includes(pathname || '')

    const isStandardPage = !isHomePage && !isActivityPage && !isDestinationsPage && !isTripsPage && !isMapPage && !isTransportPage

    const effectiveDarkTextDesktop = isMapPage ? false : (isHomePage || isActivityPage || isDestinationsPage || isSupportPage || isTripsPage || isTransportPage ? true : (isStandardPage ? true : useDarkTextDesktop))
    const effectiveDarkTextMobile = isMapPage ? false : (isHomePage || isActivityPage || isDestinationsPage || isSupportPage || isTripsPage || isTransportPage ? true : (isStandardPage ? true : useDarkTextMobile))

    const textColor = `${effectiveDarkTextMobile ? 'text-slate-700/80' : 'text-white/90'} ${effectiveDarkTextDesktop ? 'md:text-slate-800' : 'md:text-white'}`
    const hoverColor = `${effectiveDarkTextMobile ? 'hover:text-slate-900' : 'hover:text-white'} ${effectiveDarkTextDesktop ? 'md:hover:text-black' : 'md:hover:text-slate-200'}`
    const iconColor = `${effectiveDarkTextMobile ? 'stroke-slate-700/80' : 'stroke-white'} ${effectiveDarkTextDesktop ? 'md:stroke-slate-700/80' : 'md:stroke-white'}`
    const iconBg = `${effectiveDarkTextMobile ? 'bg-black/5' : 'bg-black/20'} ${effectiveDarkTextDesktop ? 'md:bg-black/5' : 'md:bg-white/20'}`
    const iconBorder = `${effectiveDarkTextMobile ? 'border-black/10' : 'border-transparent'} ${effectiveDarkTextDesktop ? 'md:border-black/10' : 'md:border-white/20'}`
    const iconHoverBg = `${effectiveDarkTextMobile ? 'hover:bg-black/10' : 'hover:bg-white/30'} ${effectiveDarkTextDesktop ? 'md:hover:bg-black/10' : 'md:hover:bg-white/30'}`
    const logoFilter = `${effectiveDarkTextMobile ? 'brightness-0 opacity-80' : ''} ${effectiveDarkTextDesktop ? 'md:brightness-0 md:opacity-80' : 'md:brightness-100 md:opacity-100'}`

    const headerClasses = isActivityPage
        ? "fixed top-0 left-0 right-0 z-50 w-full h-14 md:h-20 pointer-events-none bg-white shadow-sm"
        : isDestinationsPage || isSupportPage || isTripsPage || isTransportPage
        ? "sticky top-0 left-0 right-0 z-50 w-full h-14 md:h-20 pointer-events-none bg-white/95 backdrop-blur-md shadow-sm"
        : isHomePage
        ? `max-md:fixed md:sticky top-0 left-0 right-0 z-50 h-14 md:h-20 w-full min-w-0 max-w-full pointer-events-none bg-white shadow-[0_1px_0_#EBEBEB,0_8px_16px_-12px_rgba(0,0,0,0.12)] transition-transform duration-200 ease-out ${
            exploreMapOpen || !chromeHidden ? "max-md:translate-y-0" : "max-md:-translate-y-[7rem] max-md:pointer-events-none"
          }`
        : "absolute top-0 left-0 right-0 z-50 md:z-40 w-full h-14 md:h-auto md:pt-10 md:pb-12 pointer-events-none"

    return (
        <>
        <header className={headerClasses}>
            <div className={`${PAGE_SHELL} flex min-w-0 items-center justify-between pointer-events-auto h-14 md:h-full`}>
                <div className="flex items-center gap-3">
                    {exploreMapOpen && (
                        <button
                            type="button"
                            onClick={() => setExploreMapOpen(false)}
                            className="lg:hidden flex items-center justify-center -ml-1 p-1 rounded-full hover:bg-black/5 active:scale-90 transition-transform cursor-pointer touch-manipulation"
                            aria-label="Back"
                        >
                            <ChevronLeft className={`w-6 h-6 ${iconColor}`} />
                        </button>
                    )}
                    {isActivityPage && (
                        <button
                            type="button"
                            onClick={() => {
                                const from = consumePageReturn()
                                if (from && from.split("?")[0] !== "/") {
                                    router.push(from, { scroll: false })
                                    return
                                }
                                if (isHotelPage) {
                                    markHomeArriveTop()
                                    router.push("/?vertical=hotel", { scroll: false })
                                    return
                                }
                                try {
                                    const dest = sessionStorage.getItem("islandfull:return-dest")
                                    if (dest) {
                                        router.push(`/destinations/${dest}`)
                                        return
                                    }
                                } catch {
                                    // Ignore storage failures and go home.
                                }
                                suppressHomeHeader()
                                router.replace(from || peekHomeReturnHref(), { scroll: false })
                            }}
                            className="flex items-center justify-center -ml-1 p-1 rounded-full hover:bg-black/5 transition-colors"
                            aria-label="Back to previous page"
                        >
                            <ChevronLeft className={`w-6 h-6 ${iconColor}`} />
                        </button>
                    )}
                    {isTripsPage && (
                        <Link
                            href="/"
                            scroll={false}
                            onClick={() => markHomeArriveTop()}
                            className="flex items-center justify-center -ml-1 p-1 rounded-full hover:bg-black/5 active:scale-90 transition-transform cursor-pointer touch-manipulation"
                            aria-label="Back to home"
                        >
                            <ChevronLeft className={`w-6 h-6 ${iconColor}`} />
                        </Link>
                    )}
                    {isTransportPage && (
                        <Link
                            href="/transport"
                            scroll={false}
                            onClick={() => markHomeArriveTop()}
                            className="flex items-center justify-center -ml-1 p-1 rounded-full hover:bg-black/5 active:scale-90 transition-transform cursor-pointer touch-manipulation"
                            aria-label="Back to transport"
                        >
                            <ChevronLeft className={`w-6 h-6 ${iconColor}`} />
                        </Link>
                    )}
                    {isDestinationsPage && (
                        <button
                            type="button"
                            onClick={() => {
                                const event = new CustomEvent("islandfull:destinations-back", { cancelable: true })
                                if (!window.dispatchEvent(event)) return
                                markHomeArriveTop()
                                router.push("/", { scroll: false })
                            }}
                            className="md:hidden flex items-center justify-center -ml-1 p-1 rounded-full hover:bg-black/5 active:scale-90 transition-transform cursor-pointer touch-manipulation"
                            aria-label="Go back"
                        >
                            <ChevronLeft className={`w-6 h-6 ${iconColor}`} />
                        </button>
                    )}
                    {pathname === '/map' && !exploreMapOpen && (
                        <Link href="/" scroll={false} onClick={() => markHomeArriveTop()} className="md:hidden flex items-center justify-center w-8 h-8 rounded-full bg-black/20 backdrop-blur-md text-white border border-white/20 transition-colors active:bg-black/40 active:scale-90 cursor-pointer touch-manipulation">
                            <ArrowLeft className="w-4 h-4" />
                        </Link>
                    )}
                    <Link
                        href="/"
                        scroll={false}
                        onClick={(event) => {
                            if (exploreMapOpen) {
                                event.preventDefault()
                                setExploreMapOpen(false)
                                return
                            }
                            if (pathname !== "/") markHomeArriveTop()
                        }}
                        className={`flex items-center cursor-pointer`}
                    >
                        <Image
                            src={effectiveDarkTextMobile ? '/logo_dark.png' : '/logo_light.png'}
                            alt="IslandFull"
                            width={140}
                            height={40}
                            className={`block md:hidden h-6 w-auto object-contain`}
                            priority
                        />
                        <Image
                            src={effectiveDarkTextDesktop ? '/logo_dark.png' : '/logo_light.png'}
                            alt="IslandFull"
                            width={140}
                            height={40}
                            className={`hidden md:block h-10 w-auto object-contain`}
                            priority
                        />
                    </Link>
                </div>

                {/* Desktop Navigation */}
                <nav
                    className={`hidden md:flex items-center gap-1 text-sm font-medium ${textColor}`}
                >
                    {(
                        [
                            { href: "/?vertical=tour", label: "Tour", vertical: "tour" },
                            { href: "/transport", label: "Transport", vertical: "transport" },
                            { href: "/?vertical=hotel", label: "Hotels", vertical: "hotel" },
                            { href: "/events", label: "Events" },
                            { href: "/destinations", label: "Destinations" },
                            { href: "/trips", label: "Trips" },
                            { href: "/contact", label: "Contact Us" },
                        ] as const
                    )
                        .filter((item) => !("vertical" in item && item.vertical === "hotel") || HOTELS_PUBLIC)
                        .map((item) => {
                        const isActive = navHint
                            ? "vertical" in item
                                ? navHint === item.vertical
                                : navHint === item.href
                            : "vertical" in item && item.vertical === "tour"
                                ? (pathname === "/" && storeVertical === "tour") || Boolean(pathname?.startsWith("/activity"))
                                : "vertical" in item && item.vertical === "transport"
                                ? (pathname === "/" && storeVertical === "transport") || Boolean(pathname?.startsWith("/transport"))
                                : "vertical" in item && item.vertical === "hotel"
                                ? (pathname === "/" && storeVertical === "hotel") || Boolean(pathname?.startsWith("/hotel"))
                                : Boolean(pathname?.startsWith(item.href))
                        const activeClass = "bg-[#FFC72C] text-zinc-900 font-bold"

                        return (
                            <Link
                                key={item.href}
                                href={item.href}
                                scroll={false}
                                onClick={() => {
                                    setNavHint("vertical" in item && item.vertical ? item.vertical : item.href)
                                    if ("vertical" in item && item.vertical) {
                                        setBrowseVertical(publicVertical(item.vertical))
                                        if (isListingHome) {
                                            const y = window.scrollY
                                            jumpHomeScroll(y)
                                            window.setTimeout(() => jumpHomeScroll(y), 50)
                                            return
                                        }
                                        markHomeArriveTop()
                                    }
                                }}
                                className={`w-[6.5rem] shrink-0 flex items-center justify-center px-1 py-1.5 rounded-full whitespace-nowrap ${
                                    isActive ? activeClass : hoverColor
                                }`}
                            >
                                {item.label}
                            </Link>
                        )
                    })}
                </nav>

                <div className="flex items-center gap-2 md:gap-4">
                    {isListingHome && !searchOpen && !exploreMapOpen ? (
                        <button
                            type="button"
                            onClick={() => setSearchOpen(true)}
                            className={`md:hidden w-8 h-8 rounded-full flex items-center justify-center cursor-pointer touch-manipulation transition-colors ${iconBg} ${iconHoverBg} ${iconBorder}`}
                            aria-label="Search"
                        >
                            <Search className={`w-4 h-4 ${iconColor}`} />
                        </button>
                    ) : null}
                    {pathname === '/map' ? (
                        <Link href="/" className="hidden md:flex items-center gap-1.5 px-5 py-2 bg-rose-500 hover:bg-rose-600 text-white text-sm font-bold rounded-full transition-all hover:scale-105 active:scale-95 shadow-lg shadow-rose-500/20">
                            <ArrowLeft className="w-4 h-4" /> Back
                        </Link>
                    ) : isListingHome ? (
                        <button
                            type="button"
                            onClick={() => toggleExploreMap()}
                            className="hidden md:flex items-center gap-1.5 px-5 py-2 bg-rose-500 hover:bg-rose-600 text-white text-sm font-bold rounded-full transition-all hover:scale-105 active:scale-95 shadow-lg shadow-rose-500/20"
                            aria-pressed={exploreMapOpen}
                        >
                            🌍 {exploreMapOpen ? "Hide map" : "Explore Map"}
                        </button>
                    ) : (
                        <Link href="/map" className="hidden md:flex items-center gap-1.5 px-5 py-2 bg-rose-500 hover:bg-rose-600 text-white text-sm font-bold rounded-full transition-all hover:scale-105 active:scale-95 shadow-lg shadow-rose-500/20">
                            🌍 Explore Map
                        </Link>
                    )}
                    <UserNavMenu
                        triggerClassName={`w-8 h-8 md:w-10 md:h-10 ${iconBg} backdrop-blur-md rounded-full flex items-center justify-center cursor-pointer ${iconHoverBg} transition-colors ${iconBorder}`}
                        iconClassName={`w-4 h-4 md:w-5 md:h-5 ${iconColor}`}
                    />
                </div>
            </div>
        </header>
        {isActivityPage ? <div className="h-14 md:h-20 shrink-0" aria-hidden /> : null}
        </>
    )
}
