import Link from "next/link"
import { destinationBadgeFor } from "@/lib/destination-badges"

const rosePill =
  "inline-flex items-center gap-1 md:gap-1.5 shrink-0 bg-[#fa385f] text-white text-[11px] md:text-sm font-bold tracking-wide uppercase px-2.5 py-1 md:px-5 md:py-2.5 rounded-full whitespace-nowrap"

const sizeClass = {
  md: "h-12 w-12 md:h-14 md:w-14",
  lg: "h-16 w-16 md:h-20 md:w-20",
  hero: "h-[5.5rem] w-[5.5rem] md:h-32 md:w-32",
  tile: "h-full w-full",
}

export function DestinationBadge({
  location,
  size = "lg",
  linked = true,
  pill = false,
}: {
  location: string
  size?: keyof typeof sizeClass
  linked?: boolean
  pill?: boolean
}) {
  const badge = destinationBadgeFor(location)
  if (!badge || pill) {
    const text = badge?.label || location
    const label = <span className={rosePill}>{text}</span>
    if (linked && badge) {
      return (
        <Link href={`/destinations/${badge.slug}`} prefetch className="inline-flex shrink-0">
          {label}
        </Link>
      )
    }
    return label
  }

  const pin = (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={badge.src}
      alt={linked ? "" : badge.label}
      width={128}
      height={128}
      className={`${sizeClass[size]} object-contain drop-shadow-[0_4px_10px_rgba(15,23,42,0.22)] pointer-events-none`}
    />
  )

  if (!linked) {
    return <span className="inline-flex shrink-0 leading-none">{pin}</span>
  }

  return (
    <Link
      href={`/destinations/${badge.slug}`}
      prefetch
      aria-label={`${badge.label} destination`}
      title={badge.label}
      className="inline-flex shrink-0 leading-none"
    >
      {pin}
    </Link>
  )
}
