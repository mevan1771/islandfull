export type DestinationBadgeArt = {
  src: string
  slug: string
  label: string
}

const BADGES: Record<string, DestinationBadgeArt> = {
  galle: { src: "/images/badges/galle.png?v=1", slug: "galle", label: "Galle" },
  hikkaduwa: { src: "/images/badges/hikkaduwa.png?v=1", slug: "hikkaduwa", label: "Hikkaduwa" },
  mirissa: { src: "/images/badges/mirissa.png?v=1", slug: "mirissa", label: "Mirissa" },
  yala: { src: "/images/badges/yala.png?v=1", slug: "yala", label: "Yala" },
  ella: { src: "/images/badges/ella.png?v=1", slug: "ella", label: "Ella" },
  kandy: { src: "/images/badges/kandy.png?v=3", slug: "kandy", label: "Kandy" },
  sigiriya: { src: "/images/badges/sigiriya.png?v=1", slug: "sigiriya", label: "Sigiriya" },
  colombo: { src: "/images/badges/colombo.png?v=1", slug: "colombo", label: "Colombo" },
  trincomalee: { src: "/images/badges/trincomalee.png?v=1", slug: "trincomalee", label: "Trincomalee" },
  "arugam-bay": { src: "/images/badges/arugam-bay.png?v=1", slug: "arugam-bay", label: "Arugam Bay" },
}

const MATCHES: { test: string; key: keyof typeof BADGES }[] = [
  { test: "trincomalee", key: "trincomalee" },
  { test: "nilaveli", key: "trincomalee" },
  { test: "uppuveli", key: "trincomalee" },
  { test: "hikkaduwa", key: "hikkaduwa" },
  { test: "arugam", key: "arugam-bay" },
  { test: "pottuvil", key: "arugam-bay" },
  { test: "sigiriya", key: "sigiriya" },
  { test: "pidurangala", key: "sigiriya" },
  { test: "tissamaharama", key: "yala" },
  { test: "mount lavinia", key: "colombo" },
  { test: "colombo", key: "colombo" },
  { test: "unawatuna", key: "galle" },
  { test: "bandarawela", key: "ella" },
  { test: "mirissa", key: "mirissa" },
  { test: "kandy", key: "kandy" },
  { test: "galle", key: "galle" },
  { test: "yala", key: "yala" },
  { test: "ella", key: "ella" },
]

export function destinationBadgeFor(location?: string | null): DestinationBadgeArt | null {
  const text = String(location || "").toLowerCase()
  if (!text) return null
  const hit = MATCHES.find((row) => text.includes(row.test))
  return hit ? BADGES[hit.key] : null
}
