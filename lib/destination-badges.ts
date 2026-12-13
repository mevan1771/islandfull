export type DestinationBadgeArt = {
  src: string
  slug: string
  label: string
}

const BADGES: Record<string, DestinationBadgeArt> = {
  kandy: {
    src: "/images/badges/kandy.png?v=2",
    slug: "kandy",
    label: "Kandy",
  },
}

export function destinationBadgeFor(location?: string | null): DestinationBadgeArt | null {
  const text = String(location || "").toLowerCase()
  if (!text) return null
  if (text.includes("kandy")) return BADGES.kandy
  return null
}
