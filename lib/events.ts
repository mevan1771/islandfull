import { isSaturday, isSunday, isValid, parse, startOfToday } from "date-fns"
import { format } from "date-fns"

const ISO_DATE = /(\d{4}-\d{2}-\d{2})/
const TIME_BIT = /(?:·\s*)?(\d{1,2}:\d{2}\s*(?:AM|PM|am|pm)?)/

export function parseEventDateIso(duration: string | null | undefined): string | null {
  const match = String(duration || "").match(ISO_DATE)
  return match?.[1] ?? null
}

export function parseEventTime(duration: string | null | undefined): string | null {
  const match = String(duration || "").match(TIME_BIT)
  return match?.[1]?.trim() ?? null
}

export function eventDateObject(duration: string | null | undefined): Date | null {
  const iso = parseEventDateIso(duration)
  if (!iso) return null
  const d = parse(iso, "yyyy-MM-dd", new Date())
  return isValid(d) ? d : null
}

export function formatEventWhen(duration: string | null | undefined): string {
  const date = eventDateObject(duration)
  const time = parseEventTime(duration)
  if (!date) return duration?.trim() || "Date TBC"
  const day = format(date, "EEE d MMM")
  return time ? `${day} · ${time}` : day
}

export function isUpcomingEvent(duration: string | null | undefined): boolean {
  const date = eventDateObject(duration)
  if (!date) return true
  return date >= startOfToday()
}

export function eventSortValue(duration: string | null | undefined): number {
  const date = eventDateObject(duration)
  return date ? date.getTime() : Number.MAX_SAFE_INTEGER
}

export function sortEventsByDate<T extends { duration?: string | null }>(events: T[]): T[] {
  return [...events].sort((a, b) => eventSortValue(a.duration) - eventSortValue(b.duration))
}

export type EventDayBucket = {
  iso: string | null
  count: number
}

export function groupEventsByDay<T extends { duration?: string | null }>(events: T[]): EventDayBucket[] {
  const counts = new Map<string, number>()
  for (const event of events) {
    const iso = parseEventDateIso(event.duration) || "tbc"
    counts.set(iso, (counts.get(iso) || 0) + 1)
  }
  return [...counts.entries()]
    .sort(([a], [b]) => {
      if (a === "tbc") return 1
      if (b === "tbc") return -1
      return a.localeCompare(b)
    })
    .map(([iso, count]) => ({ iso: iso === "tbc" ? null : iso, count }))
}

export function isWeekendEvent(duration: string | null | undefined): boolean {
  const date = eventDateObject(duration)
  if (!date) return false
  return isSaturday(date) || isSunday(date)
}

export function isTicketedEvent(
  duration?: string | null,
  bookingType?: string | null,
  eventTicketed?: boolean | null
): boolean {
  if (eventTicketed === false) return false
  if (bookingType === "info_only") return false
  const text = String(duration || "").toLowerCase()
  if (/\binfo\b/.test(text) || text.includes("details only")) return false
  return true
}

export function composeEventDuration(date: string, time: string, ticketed: boolean) {
  const bits = [date.trim()].filter(Boolean)
  if (time.trim()) bits.push(time.trim())
  bits.push(ticketed ? "book" : "info")
  return bits.join(" · ")
}

export function eventWhatsAppHref(title: string) {
  const text = `Hi Islandfull, I have a question about the event: ${title}`
  return `https://wa.me/447342573235?text=${encodeURIComponent(text)}`
}
