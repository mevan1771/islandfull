export type DestinationBadgeArt = {
  src: string
  slug: string
  label: string
}

const BADGES: Record<string, DestinationBadgeArt> = {
  galle: { src: "/images/badges/galle.png?v=1", slug: "galle", label: "Galle" },
  sigiriya: { src: "/images/badges/sigiriya.png?v=1", slug: "sigiriya", label: "Sigiriya" },
  kandy: { src: "/images/badges/kandy.png?v=3", slug: "kandy", label: "Kandy" },
  yala: { src: "/images/badges/yala.png?v=1", slug: "yala", label: "Yala" },
  mirissa: { src: "/images/badges/mirissa.png?v=1", slug: "mirissa", label: "Mirissa" },
}

const MATCHES: { test: string; key: keyof typeof BADGES }[] = [
  { test: "sigiriya", key: "sigiriya" },
  { test: "pidurangala", key: "sigiriya" },
  { test: "kandy", key: "kandy" },
  { test: "galle", key: "galle" },
  { test: "unawatuna", key: "galle" },
  { test: "yala", key: "yala" },
  { test: "tissamaharama", key: "yala" },
  { test: "mirissa", key: "mirissa" },
]

export function destinationBadgeFor(location?: string | null): DestinationBadgeArt | null {
  const text = String(location || "").toLowerCase()
  if (!text) return null
  const hit = MATCHES.find((row) => text.includes(row.test))
  return hit ? BADGES[hit.key] : null
}
