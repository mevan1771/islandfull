"use client"

import { useEffect, useRef, useState } from "react"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { ALL_CATEGORY_ICON, SAVED_CATEGORY_ICON, resolveCategoryIcon } from "@/lib/category-icons"
import { jumpHomeScroll } from "@/lib/home-scroll"
import { listingsHref, verticalFromLocation } from "@/lib/listing-path"
import { useHomeBrowseCategories, useHomeBrowseStore } from "@/store/useHomeBrowseStore"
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

  const iconBox = compact ? "h-10 w-10" : "h-11 w-11 md:h-16 md:w-16 xl:h-20 xl:w-20"
  const scrollerRef = useRef<HTMLDivElement>(null)
  const drag = useRef({ active: false, moved: false, x: 0, left: 0 })

  useEffect(() => {
    const el = scrollerRef.current
    if (!el) return
    const onWheel = (event: WheelEvent) => {
      if (el.scrollWidth <= el.clientWidth + 4) return
      if (Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return
      el.scrollLeft += event.deltaY
      event.preventDefault()
    }
    el.addEventListener("wheel", onWheel, { passive: false })
    return () => el.removeEventListener("wheel", onWheel)
  }, [categories.length])

  return (
    <div
      ref={scrollerRef}
      data-lenis-prevent
      className="flex w-full min-w-0 max-w-full overflow-x-auto flex-nowrap items-end gap-1 sm:gap-2 md:gap-1 lg:justify-between cursor-grab active:cursor-grabbing [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]"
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
            className="flex flex-col items-center justify-end shrink-0 min-w-[3.4rem] md:min-w-0 md:flex-1 px-1 cursor-pointer touch-manipulation select-none active:scale-90 transition-transform duration-75"
          >
            <span className={`flex ${iconBox} items-center justify-center ${current ? "scale-105 md:scale-110" : ""}`}>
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
  )
}
