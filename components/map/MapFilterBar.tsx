"use client"

import { Compass, Heart, ArrowLeft } from "lucide-react"

interface MapFilterBarProps {
  activeCategory: string
  onCategoryChange: (cat: string) => void
  isTourSelected?: boolean
  dynamicCategories?: any[]
  currentVertical: string
  onVerticalChange: (v: string) => void
  lockVertical?: boolean
}

export function MapFilterBar({
  activeCategory,
  onCategoryChange,
  isTourSelected,
  dynamicCategories = [],
  currentVertical,
  onVerticalChange,
  lockVertical = false,
}: MapFilterBarProps) {
  const CATEGORIES: { id: string; name: string; icon?: any; isVertical?: boolean }[] =
    lockVertical
      ? [
          { id: "all", name: "All", icon: Compass },
          { id: "saved", name: "", icon: Heart },
          ...dynamicCategories.map((c) => ({ id: c.slug, name: c.name })),
        ]
      : currentVertical === "all"
      ? [
          { id: "all", name: "All", icon: Compass },
          { id: "saved", name: "", icon: Heart },
          { id: "tour", name: "Tours", isVertical: true },
          { id: "transport", name: "Transport", isVertical: true },
          { id: "hotel", name: "Hotels", isVertical: true },
        ]
      : [
          { id: "back", name: "All", icon: ArrowLeft, isVertical: true },
          ...dynamicCategories.map((c) => ({ id: c.slug, name: c.name })),
        ]

  return (
    <div
      className={`absolute left-3 right-3 z-40 transition-all duration-500 ease-out bottom-[max(0.75rem,env(safe-area-inset-bottom,0px))] md:bottom-8 md:left-1/2 md:right-auto md:-translate-x-1/2 md:w-max md:max-w-2xl ${
        isTourSelected ? "translate-y-[150%] opacity-0 pointer-events-none" : "translate-y-0 opacity-100 pointer-events-auto"
      }`}
    >
      <div className="flex items-center justify-between md:justify-start w-full md:w-auto gap-0 md:gap-1 overflow-x-auto bg-white/95 backdrop-blur-md p-1 rounded-full shadow-lg hide-scrollbar">
        {CATEGORIES.map((cat) => {
          const isActive = !cat.isVertical && activeCategory === cat.id
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => {
                if (cat.isVertical) {
                  onVerticalChange(cat.id === "back" ? "all" : cat.id)
                } else {
                  onCategoryChange(cat.id)
                }
              }}
              className={`flex items-center justify-center gap-1 px-2.5 md:px-4 py-1.5 rounded-full text-[13px] md:text-sm font-semibold transition-colors flex-shrink-0 touch-manipulation
                ${
                  isActive
                    ? "bg-zinc-900 text-white shadow-md"
                    : "bg-transparent text-zinc-600 active:bg-zinc-200 hover:bg-zinc-100 hover:text-zinc-900"
                }`}
            >
              {cat.icon ? (
                <cat.icon className={`w-4 h-4 ${cat.id === "saved" && isActive ? "text-rose-500 fill-rose-500" : ""}`} />
              ) : null}
              {cat.name ? <span>{cat.name}</span> : null}
            </button>
          )
        })}
      </div>
    </div>
  )
}
