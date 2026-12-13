import Link from "next/link"
import { destinationBadgeFor } from "@/lib/destination-badges"

const rosePill =
  "inline-flex items-center gap-1 md:gap-1.5 shrink-0 bg-[#fa385f] text-white text-[11px] md:text-sm font-bold tracking-wide uppercase px-2.5 py-1 md:px-5 md:py-2.5 rounded-full whitespace-nowrap"

export function DestinationBadge({ location }: { location: string }) {
  const badge = destinationBadgeFor(location)
  if (!badge) {
    return <span className={rosePill}>{location}</span>
  }

  return (
    <Link
      href={`/destinations/${badge.slug}`}
      prefetch
      aria-label={`${badge.label} destination`}
      title={badge.label}
      className="relative inline-flex h-8 w-8 md:h-11 md:w-11 shrink-0 items-center justify-center overflow-hidden rounded-full bg-white shadow-[0_1px_3px_rgba(15,23,42,0.14)] ring-1 ring-zinc-200/80"
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={badge.src}
        alt=""
        width={88}
        height={88}
        className="h-full w-full object-contain contrast-[0.96] saturate-[0.88]"
      />
    </Link>
  )
}
