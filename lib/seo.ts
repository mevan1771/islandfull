import type { Metadata } from "next"

export const SITE_URL = "https://islandfull.com"
export const SITE_NAME = "IslandFull"
export const SITE_TAGLINE = "Book tours, hotels, and private transport with local hosts in Sri Lanka."
export const DEFAULT_OG = "/og.jpg"

function cleanSearchText(value: string) {
  return String(value || "")
    .replace(/<[^>]+>/g, " ")
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, "")
    .replace(/\s+/g, " ")
    .trim()
}

function clipSearchText(text: string, max = 160) {
  if (text.length <= max) return text
  const cut = text.slice(0, max - 1)
  const at = cut.lastIndexOf(" ")
  return `${cut.slice(0, at > 90 ? at : max - 1)}…`
}

export function listingFromPrice(priceUsd?: number | null, discountPrice?: number | null) {
  const listed = Number(priceUsd) || 0
  const sale = Number(discountPrice) || 0
  if (sale > 0 && listed > 0) return Math.min(sale, listed)
  return listed > 0 ? listed : 0
}

export function listingSearchTitle(
  title: string,
  location?: string | null,
  priceUsd?: number | null
) {
  const clean = cleanSearchText(title)
  const loc = cleanSearchText(String(location || "")).replace(/,?\s*Sri Lanka/i, "").trim()
  if (!clean) return SITE_NAME
  let core = loc && !clean.toLowerCase().includes(loc.toLowerCase()) ? `${clean} in ${loc}` : clean
  const price = listingFromPrice(priceUsd)
  if (price > 0) {
    const withPrice = `${core} from $${Math.round(price)}`
    if (withPrice.length <= 52) core = withPrice
  }
  return `${core} | ${SITE_NAME}`
}

export function listingSearchDescription({
  title,
  location,
  duration,
  priceUsd,
  discountPrice,
  description,
}: {
  title: string
  location?: string | null
  duration?: string | null
  priceUsd?: number | null
  discountPrice?: number | null
  description?: string | null
}) {
  const name = cleanSearchText(title) || "this experience"
  const loc = cleanSearchText(String(location || "")).replace(/,?\s*Sri Lanka/i, "").trim()
  const price = listingFromPrice(priceUsd, discountPrice)
  const time = cleanSearchText(String(duration || ""))
  const lead = [
    `Book ${name}${loc ? ` in ${loc}` : " in Sri Lanka"} with a local IslandFull host.`,
    price > 0 ? `From $${Math.round(price)}${time ? `, ${time}` : ""}.` : time ? time + "." : "",
    "Check dates and message us on WhatsApp to book.",
  ]
    .filter(Boolean)
    .join(" ")
  const extra = cleanSearchText(String(description || ""))
  if (!extra) return clipSearchText(lead)
  return clipSearchText(`${lead} ${extra}`)
}

export function absUrl(path = "/") {
  if (path.startsWith("http")) return path
  const clean = path.startsWith("/") ? path : `/${path}`
  return `${SITE_URL}${clean}`
}

export function pageMeta({
  title,
  description,
  path,
  image = DEFAULT_OG,
  index = true,
  keywords,
}: {
  title: string
  description: string
  path: string
  image?: string
  index?: boolean
  keywords?: string[]
}): Metadata {
  const url = absUrl(path)
  const ogImage = image.startsWith("http") ? image : absUrl(image)
  const fullTitle = `${title} | ${SITE_NAME}`
  return {
    title: { absolute: fullTitle },
    description,
    keywords,
    alternates: { canonical: url },
    robots: index
      ? { index: true, follow: true, googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1, "max-video-preview": -1 } }
      : { index: false, follow: false },
    openGraph: {
      type: "website",
      locale: "en_US",
      url,
      siteName: SITE_NAME,
      title: `${title} | ${SITE_NAME}`,
      description,
      images: [{ url: ogImage, width: 1200, height: 630, alt: title }],
    },
    twitter: {
      card: "summary_large_image",
      title: `${title} | ${SITE_NAME}`,
      description,
      images: [ogImage],
    },
  }
}

export function jsonLd(data: Record<string, unknown> | Record<string, unknown>[]) {
  return JSON.stringify(data).replace(/</g, "\\u003c")
}

export function organizationJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "TravelAgency",
    "@id": `${SITE_URL}/#organization`,
    name: SITE_NAME,
    url: SITE_URL,
    logo: absUrl("/icon.png"),
    image: absUrl(DEFAULT_OG),
    description: SITE_TAGLINE,
    email: "info@islandfull.com",
    telephone: "+447342573235",
    areaServed: { "@type": "Country", name: "Sri Lanka" },
    priceRange: "$$",
    currenciesAccepted: "USD",
    contactPoint: [
      {
        "@type": "ContactPoint",
        contactType: "customer support",
        email: "info@islandfull.com",
        telephone: "+447342573235",
        availableLanguage: ["English"],
      },
    ],
  }
}

export function websiteJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${SITE_URL}/#website`,
    url: SITE_URL,
    name: SITE_NAME,
    description: SITE_TAGLINE,
    inLanguage: "en",
    publisher: { "@id": `${SITE_URL}/#organization` },
  }
}

export function breadcrumbJsonLd(items: { name: string; path: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: absUrl(item.path),
    })),
  }
}

export function faqJsonLd(faqs: { question: string; answer: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((faq) => ({
      "@type": "Question",
      name: faq.question,
      acceptedAnswer: { "@type": "Answer", text: faq.answer },
    })),
  }
}

export function listingProductJsonLd({
  name,
  description,
  path,
  image,
  priceUsd,
  location,
}: {
  name: string
  description: string
  path: string
  image?: string | null
  priceUsd?: number | null
  location?: string | null
}) {
  const url = absUrl(path)
  const price = listingFromPrice(priceUsd)
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name,
    description,
    url,
    image: image || absUrl(DEFAULT_OG),
    brand: { "@type": "Brand", name: SITE_NAME },
    category: "Travel",
    areaServed: location || "Sri Lanka",
    ...(price > 0
      ? {
          offers: {
            "@type": "Offer",
            url,
            priceCurrency: "USD",
            price: String(Math.round(price)),
            availability: "https://schema.org/InStock",
          },
        }
      : {}),
  }
}

export function destinationSearchMeta(name: string) {
  const extras: Record<string, { title: string; description: string }> = {
    Galle: {
      title: "Galle Fort tours, cooking class and Koggala boat safari",
      description:
        "Book a Galle Fort cooking class, Koggala Lake boat safari, and south-coast tours with local hosts. See prices in USD and WhatsApp to book.",
    },
    Mirissa: {
      title: "Mirissa surf lessons and swim with turtles",
      description:
        "Book surf lessons in Mirissa and swim with sea turtles in Sri Lanka with a local host. Compare prices and dates on IslandFull.",
    },
    Sigiriya: {
      title: "Sigiriya, Dambulla and Pleasure Island tours",
      description:
        "Book Sigiriya climbs, Dambulla cave visits, and Pleasure Island Dambulla with local hosts. Prices in USD on IslandFull.",
    },
    Weligama: {
      title: "Weligama surf lessons and south-coast tours",
      description:
        "Learn to surf in Weligama Bay and book nearby Mirissa and Galle tours with local IslandFull hosts.",
    },
    Yala: {
      title: "Yala National Park safari with a local host",
      description:
        "Book a Yala jeep safari with a local host. Dawn drives for leopards and elephants, with prices in USD.",
    },
    Kandy: {
      title: "Kandy tours, temples and e-bike rides",
      description:
        "Book Kandy Temple of the Tooth visits, heritage e-bike tours, and hill-country days with local hosts.",
    },
    Ella: {
      title: "Ella tours, Nine Arch Bridge and tea country",
      description:
        "Plan Ella Rock, Nine Arch Bridge, and tea-country days with local IslandFull hosts.",
    },
    Hikkaduwa: {
      title: "Hikkaduwa snorkelling, turtles and beach tours",
      description:
        "Book Hikkaduwa reef snorkelling and turtle trips with local hosts on IslandFull.",
    },
  }
  const custom = extras[name]
  if (custom) return custom
  return {
    title: `${name} tours and things to do in Sri Lanka`,
    description: `Book ${name} tours, activities, and local hosts in Sri Lanka. See prices in USD and WhatsApp IslandFull to book.`,
  }
}

export function serviceJsonLd({
  name,
  description,
  path,
  serviceType,
}: {
  name: string
  description: string
  path: string
  serviceType: string
}) {
  return {
    "@context": "https://schema.org",
    "@type": "Service",
    name,
    serviceType,
    description,
    url: absUrl(path),
    provider: { "@id": `${SITE_URL}/#organization` },
    areaServed: { "@type": "Country", name: "Sri Lanka" },
    audience: { "@type": "Audience", audienceType: "International travelers" },
    offers: {
      "@type": "Offer",
      url: absUrl("/transport/plan"),
      priceCurrency: "USD",
      availability: "https://schema.org/InStock",
      description: "Send your own price to local car and van hosts. No payment until a host accepts.",
    },
  }
}
