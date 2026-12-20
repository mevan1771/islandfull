"use client"

import { CalendarDays, MapPin, MessageCircle } from "lucide-react"
import { eventWhatsAppHref, formatEventWhen } from "@/lib/events"

export function EventInfoPanel({
  title,
  location,
  duration,
  checkoutSlot,
}: {
  title: string
  location?: string | null
  duration?: string | null
  checkoutSlot?: "desktop" | "mobile"
}) {
  const when = formatEventWhen(duration)
  const wa = eventWhatsAppHref(title)
  const showDesktop = checkoutSlot !== "mobile"
  const showMobile = checkoutSlot !== "desktop"

  return (
    <>
      {showDesktop ? (
      <div className="hidden md:block rounded-3xl border border-[#EBEBEB] bg-white p-6 shadow-sm">
        <p className="text-xs font-bold uppercase tracking-wider text-rose-500">Open night</p>
        <h2 className="mt-1 text-xl font-bold text-zinc-900">No ticket to buy</h2>
        <p className="mt-2 text-sm text-zinc-600 leading-relaxed">
          This is a public or host-run night. Dates are locked — come along, or WhatsApp us if you need a table, a ride, or
          a local intro.
        </p>
        <div className="mt-5 space-y-3 text-sm font-medium text-zinc-800">
          <p className="flex items-center gap-2">
            <CalendarDays className="w-4 h-4 text-rose-500" />
            {when}
          </p>
          {location ? (
            <p className="flex items-center gap-2">
              <MapPin className="w-4 h-4 text-rose-500" />
              {location}
            </p>
          ) : null}
        </div>
        <a
          href={wa}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-6 flex h-12 items-center justify-center gap-2 rounded-xl bg-[#25D366] text-white font-bold"
        >
          <MessageCircle className="w-4 h-4" />
          Ask on WhatsApp
        </a>
      </div>
      ) : null}

      {showMobile ? (
      <div className="md:hidden fixed inset-x-0 bottom-0 z-40 border-t border-zinc-200 bg-white/95 backdrop-blur px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <div className="flex items-center gap-3">
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-bold uppercase tracking-wide text-zinc-500">One day only</p>
            <p className="text-sm font-bold text-zinc-900 truncate">{when}</p>
          </div>
          <a
            href={wa}
            target="_blank"
            rel="noopener noreferrer"
            className="h-11 px-4 rounded-xl bg-[#25D366] text-white text-sm font-bold flex items-center"
          >
            WhatsApp
          </a>
        </div>
      </div>
      ) : null}
    </>
  )
}
