import { supabase, supabaseAdmin } from "@/lib/supabase"
import { EVENT_CATEGORY_SEEDS } from "@/lib/event-categories"
import { isUpcomingEvent, sortEventsByDate } from "@/lib/events"

export type EventRow = {
  id: string
  title: string
  slug: string
  location: string | null
  duration: string | null
  cover_image_url: string | null
  card_image_url: string | null
  price_usd: number | null
  approx_lat?: number | null
  approx_lng?: number | null
  booking_type: string | null
  event_ticketed?: boolean | null
  categories: { slug: string | null; name: string | null; icon_url: string | null } | null
}

export async function ensureEventCategories() {
  for (const seed of EVENT_CATEGORY_SEEDS) {
    const { data } = await supabaseAdmin
      .from("categories")
      .select("id")
      .eq("slug", seed.slug)
      .maybeSingle()
    if (data?.id) continue
    await supabaseAdmin.from("categories").insert({
      name: seed.name,
      slug: seed.slug,
      category_type: "event",
      icon_url: null,
    })
  }
}

export async function fetchEventCategories() {
  await ensureEventCategories()
  const { data, error } = await supabase
    .from("categories")
    .select("id, name, slug")
    .eq("category_type", "event")
    .order("name")
  if (error) {
    console.error("Event categories:", error)
    return []
  }
  return data || []
}

export async function fetchPublishedEvents(opts?: { category?: string }) {
  const selectWithJoin =
    "id, title, slug, location, duration, cover_image_url, card_image_url, price_usd, booking_type, approx_lat, approx_lng, activity_categories(categories(slug, name))"
  const selectPlain =
    "id, title, slug, location, duration, cover_image_url, card_image_url, price_usd, booking_type, approx_lat, approx_lng"

  const run = (select: string) =>
    supabase
      .from("activities")
      .select(select)
      .eq("category_type", "event")
      .eq("status", "published")
      .eq("is_paused_by_host", false)
      .order("created_at", { ascending: false })
      .limit(80)

  let { data, error } = await run(selectWithJoin)
  if (error) {
    console.error("Events query:", error)
    const retry = await run(selectPlain)
    data = retry.data
    error = retry.error
  }
  if (error) {
    console.error("Events query retry:", error)
    return [] as EventRow[]
  }

  const rows = (data || []).map((row: any) => {
    const fromJoin = Array.isArray(row.activity_categories)
      ? row.activity_categories.map((item: any) => item.categories).find(Boolean)
      : null
    const cat = fromJoin || (Array.isArray(row.categories) ? row.categories[0] : row.categories) || null
    return { ...row, categories: cat } as EventRow
  }).filter((row) => isUpcomingEvent(row.duration))

  const byCategory = opts?.category
    ? rows.filter((row) => row.categories?.slug === opts.category)
    : rows
  return sortEventsByDate(byCategory)
}
