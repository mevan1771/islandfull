import { supabase } from "@/lib/supabase"
import TourForm from "@/components/admin/TourForm"
import { fetchExistingLocations } from "@/lib/admin-locations"

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

export default async function NewTourPage({
  searchParams,
}: {
  searchParams: Promise<{ type?: string }>
}) {
  const { type } = await searchParams
  const lockCategory = type === "place" ? "place" : type === "event" ? "event" : undefined
  const { data: categories } = await supabase
    .from('categories')
    .select('*')
    .order('sort_order', { ascending: true })
    .order('name');

  const { data: cancellationTiers } = await supabase
    .from('cancellation_tiers')
    .select('*')
    .order('cutoff_hours', { ascending: true });

  const existingLocations = await fetchExistingLocations()

  return (
    <div className="min-h-screen bg-zinc-50 pt-24 pb-12">
      <div className="max-w-7xl mx-auto px-4">
        <TourForm categories={categories || []} cancellationTiers={cancellationTiers || []} existingLocations={existingLocations} lockCategory={lockCategory} />
      </div>
    </div>
  )
}

