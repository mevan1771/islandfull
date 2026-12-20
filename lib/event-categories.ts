/** One-day nightlife / festival / cultural nights. Icon images can be dropped later in public/images/events/{slug}.png */

export type EventCategorySeed = {
  slug: string
  name: string
  emoji: string
  description: string
}

export const EVENT_CATEGORY_SEEDS: EventCategorySeed[] = [
  {
    slug: "beach-parties",
    name: "Beach parties",
    emoji: "🌊",
    description: "Sunset raves, full-moon nights, and sand-underfoot DJ sets.",
  },
  {
    slug: "music-festivals",
    name: "Music festivals",
    emoji: "🎧",
    description: "One-day stages, live bands, and island electronic nights.",
  },
  {
    slug: "cultural-shows",
    name: "Cultural shows",
    emoji: "🥁",
    description: "Kandyan dance, drumming, and theatre under the lights.",
  },
  {
    slug: "perahera",
    name: "Perahera",
    emoji: "🐘",
    description: "Processions, elephants, fire dancers, and temple pageantry.",
  },
  {
    slug: "new-year-vesak",
    name: "New Year & Vesak",
    emoji: "🏮",
    description: "Avurudu games, Vesak lanterns, and island-wide celebration nights.",
  },
  {
    slug: "food-night-markets",
    name: "Food & night markets",
    emoji: "🍛",
    description: "Street food crawls, hoppers after dark, and bazaar nights.",
  },
  {
    slug: "sports-fitness",
    name: "Sports & fitness",
    emoji: "🏃",
    description: "Surf comps, yoga sunsets, cricket nights, and charity runs.",
  },
  {
    slug: "wellness-retreats",
    name: "Wellness evenings",
    emoji: "🕯️",
    description: "Sound baths, full-moon meditation, and spa-side ceremonies.",
  },
  {
    slug: "art-film",
    name: "Art & film",
    emoji: "🎬",
    description: "Gallery openings, outdoor cinema, and pop-up creative nights.",
  },
  {
    slug: "community-gatherings",
    name: "Community gatherings",
    emoji: "🤝",
    description: "Village fairs, charity nights, and neighbourhood get-togethers.",
  },
]

export const EVENT_CATEGORY_EMOJI: Record<string, string> = Object.fromEntries(
  EVENT_CATEGORY_SEEDS.map((c) => [c.slug, c.emoji])
)
