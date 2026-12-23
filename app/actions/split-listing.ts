"use server"

import { supabase } from "@/lib/supabase"
import { getExchangeRate } from "@/app/actions/settings"

export async function getSplitListingBySlug(slug: string) {
  const { data: activity, error } = await supabase
    .from("activities")
    .select("*, reviews(*), hosts(*)")
    .eq("slug", slug)
    .eq("status", "published")
    .eq("is_paused_by_host", false)
    .maybeSingle()

  if (error || !activity) return null

  let cancellationTierData = null
  if (activity.cancellation_tier) {
    const { data } = await supabase
      .from("cancellation_tiers")
      .select("*")
      .eq("id", activity.cancellation_tier)
      .maybeSingle()
    cancellationTierData = data
  }

  const { data: blocks } = await supabase
    .from("activity_blocks")
    .select("blocked_date")
    .eq("activity_id", activity.id)

  const exchangeRate = await getExchangeRate()

  return {
    activity,
    cancellationTierData,
    blockedDates: (blocks || []).map((row) => row.blocked_date),
    exchangeRate,
  }
}
