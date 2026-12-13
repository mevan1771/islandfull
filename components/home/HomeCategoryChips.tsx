"use client"

import { useEffect, useRef, useState } from "react"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { ALL_CATEGORY_ICON, SAVED_CATEGORY_ICON, resolveCategoryIcon } from "@/lib/category-icons"
import { jumpHomeScroll } from "@/lib/home-scroll"
import { listingsHref, verticalFromLocation } from "@/lib/listing-path"
import { useHomeBrowseCategories, useHomeBrowseStore } from "@/store/useHomeBrowseStore"
import { useExploreMapStore } from "@/store/useExploreMapStore"
import type { HomepageCategory } from "@/lib/homepage-feed"

type Chip = {
  id: string
  name: string
  iconSrc?: string | null
}

export function HomeCategoryChips({
  dynamicCategories = [],
  compact = false,
  passive = false,
}: {
  dynamicCategories?: HomepageCategory[]
  compact?: boolean
  passive?: boolean
}) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const currentCategory = searchParams.get("category") || "all"
  const urlVertical = verticalFromLocation(pathname, searchParams.get("vertical"))
  const browseVertical = useHomeBrowseStore((s) => s.vertical)
  const [optimisticCategory, setOptimisticCategory] = useState(currentCategory)
  const browseCategories = useHomeBrowseCategories(dynamicCategories)

  useEffect(() => {
    if (browseVertical !== urlVertical) {
      setOptimisticCategory("all")
      return
    }
    setOptimisticCategory(currentCategory)
  }, [browseVertical, urlVertical, currentCategory])

  const categories: Chip[] = [
    { id: "all", name: "All", iconSrc: ALL_CATEGORY_ICON },
    { id: "saved", name: "Saved", iconSrc: SAVED_CATEGORY_ICON },
    ...browseCategories.map((category) => ({
      id: category.slug || "",
      name: category.name || "",
      iconSrc: resolveCategoryIcon(category),
    })),
  ].filter((category) => category.id)

  const goToCategory = (categoryId: string) => {
    if (passive) return
    setOptimisticCategory(categoryId)
    const params = new URLSearchParams(searchParams.toString())
    if (categoryId !== "all") params.set("category", categoryId)
    else params.delete("category")
    const href = listingsHref(pathname, params)
    const y = window.scrollY
    router.prefetch(href)
    router.push(href, { scroll: false })
    jumpHomeScroll(y)
  }

  const mapOpen = useExploreMapStore((s) => s.open)
  const tight = compact || mapOpen
  const iconBox = tight ? "h-9 w-9 md:h-12 md:w-12" : "h-9 w-9 md:h-16 md:w-16 xl:h-20 xl:w-20"
  const scrollerRef = useRef<HTMLDivElement>(null)
  const drag = useRef({ active: false, moved: false, x: 0, left: 0 })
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
    const onWheel = (event: WheelEvent) => {
      if (el.scrollWidth <= el.clientWidth + 4) return
      if (Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return
      el.scrollLeft += event.deltaY
      event.preventDefault()
    }
    update()
    el.addEventListener("wheel", onWheel, { passive: false })
    el.addEventListener("scroll", update, { passive: true })
    const ro = new ResizeObserver(update)
    ro.observe(el)
    return () => {
      el.removeEventListener("wheel", onWheel)
      el.removeEventListener("scroll", update)
      ro.disconnect()
    }
  }, [categories.length, mapOpen])

  return (
    <div className="relative min-w-0">
      {peek.left ? (
        <div
          className={`pointer-events-none absolute inset-y-0 left-0 z-10 w-10 bg-gradient-to-r to-transparent ${mapOpen ? "from-white" : "from-[#F7F7F7]"}`}
        />
      ) : null}
      {peek.right ? (
        <div
          className={`pointer-events-none absolute inset-y-0 right-0 z-10 w-10 bg-gradient-to-l to-transparent ${mapOpen ? "from-white" : "from-[#F7F7F7]"}`}
        />
      ) : null}
    <div
      ref={scrollerRef}
      data-lenis-prevent
      className="flex w-full min-w-0 overflow-x-auto flex-nowrap items-end gap-1.5 md:gap-3 snap-x snap-mandatory cursor-grab active:cursor-grabbing hide-scrollbar py-0.5 md:py-1.5"
      onPointerDown={(event) => {
        const el = scrollerRef.current
        if (!el || event.pointerType === "touch") return
        drag.current = { active: true, moved: false, x: event.clientX, left: el.scrollLeft }
      }}
      onPointerMove={(event) => {
        const el = scrollerRef.current
        if (!el || !drag.current.active) return
        const dx = event.clientX - drag.current.x
        if (Math.abs(dx) > 6) drag.current.moved = true
        if (drag.current.moved) {
          el.scrollLeft = drag.current.left - dx
        }
      }}
      onPointerUp={() => {
        drag.current.active = false
      }}
      onPointerLeave={() => {
        drag.current.active = false
      }}
    >
      {categories.map((cat) => {
        const current = optimisticCategory === cat.id
        return (
          <button
            key={cat.id}
            type="button"
            data-chip-current={current ? "true" : undefined}
            aria-current={current ? "true" : undefined}
            aria-label={cat.name}
            onPointerDown={() => {
              if (passive) return
              const params = new URLSearchParams(searchParams.toString())
              if (cat.id !== "all") params.set("category", cat.id)
              else params.delete("category")
              router.prefetch(listingsHref(pathname, params))
            }}
            onClick={(event) => {
              if (drag.current.moved) {
                event.preventDefault()
                drag.current.moved = false
                return
              }
              goToCategory(cat.id)
            }}
            className="group flex flex-col items-center justify-end shrink-0 snap-start min-w-[3.15rem] px-0.5 md:min-w-[3.5rem] md:px-1 cursor-pointer touch-manipulation select-none"
          >
            <span
              className={`flex ${iconBox} items-center justify-center transition-transform duration-200 ease-out group-hover:scale-110 group-active:scale-95 ${
                current ? "scale-105 md:scale-110" : ""
              }`}
            >
              {cat.iconSrc ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={cat.iconSrc}
                  alt=""
                  width={80}
                  height={80}
                  className="h-full w-full object-contain"
                />
              ) : (
                <span className="h-full w-full" />
              )}
            </span>
            <span
              className={`mt-0.5 md:mt-1 max-w-[4.5rem] md:max-w-[5.25rem] truncate text-[11px] md:text-sm leading-tight ${
                current ? "font-bold text-zinc-900" : "font-medium text-zinc-500"
              }`}
            >
              {cat.name}
            </span>
          </button>
        )
      })}
    </div>
    </div>
  )
}
