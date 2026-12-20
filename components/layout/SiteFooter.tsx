import Link from "next/link"
import { Globe } from "lucide-react"
import { PAGE_SHELL } from "@/lib/page-shell"

export default function SiteFooter() {
  return (
    <footer className="bg-[#F7F7F7] border-t border-[#EBEBEB] pt-7 md:pt-16 pb-6 md:pb-8">
      <div className={PAGE_SHELL}>
        <div className="grid grid-cols-2 md:grid-cols-5 gap-y-4 md:gap-y-10 gap-x-4 md:gap-8 mb-6 md:mb-12 [&>*]:min-w-0">
          {/* Column 1: Brand & Mission */}
          <div className="col-span-2 md:col-span-1 space-y-1.5 md:space-y-4 mb-1 md:mb-0">
            <Link href="/" className="text-2xl font-black text-rose-500 tracking-tight">
              IslandFull
            </Link>
            <p className="text-zinc-500 text-sm leading-snug md:leading-relaxed max-w-xs">
              Discovering authentic local experiences and curated tours across the breathtaking landscapes of Sri Lanka.
            </p>
          </div>

          <div>
            <h3 className="font-bold text-zinc-900 mb-2 md:mb-4">Get around Sri Lanka</h3>
            <ul className="space-y-1 md:space-y-3">
              <li><Link href="/events" className="text-zinc-500 hover:text-zinc-900 text-sm transition-colors">Events</Link></li>
              <li><Link href="/transport" className="text-zinc-500 hover:text-zinc-900 text-sm transition-colors">Transport</Link></li>
              <li><Link href="/transport/getting-around-sri-lanka" className="text-zinc-500 hover:text-zinc-900 text-sm transition-colors">How to get around</Link></li>
              <li><Link href="/transport/private-driver" className="text-zinc-500 hover:text-zinc-900 text-sm transition-colors">Private driver</Link></li>
              <li><Link href="/transport/airport-transfers" className="text-zinc-500 hover:text-zinc-900 text-sm transition-colors">Airport transfers (CMB)</Link></li>
              <li><Link href="/transport/plan" className="text-zinc-500 hover:text-zinc-900 text-sm transition-colors">Plan a route</Link></li>
            </ul>
          </div>

          {/* Column 2: Support */}
          <div>
            <h3 className="font-bold text-zinc-900 mb-2 md:mb-4">Support</h3>
            <ul className="space-y-1 md:space-y-3">
              <li><Link href="/help" className="text-zinc-500 hover:text-zinc-900 text-sm transition-colors">Help Center</Link></li>
              <li><Link href="/cancellation-policy" className="text-zinc-500 hover:text-zinc-900 text-sm transition-colors">Cancellation Policy</Link></li>
              <li><Link href="/contact" className="text-zinc-500 hover:text-zinc-900 text-sm transition-colors">Contact Us</Link></li>
              <li><Link href="/legal" className="text-zinc-500 hover:text-zinc-900 text-sm transition-colors">Terms & Privacy</Link></li>
            </ul>
          </div>

          {/* Column 3: Partner With Us */}
          <div>
            <h3 className="font-bold text-zinc-900 mb-2 md:mb-4">Partner With Us</h3>
            <ul className="space-y-1 md:space-y-3">
              <li><Link href="/list-your-tour" className="text-zinc-500 hover:text-zinc-900 text-sm transition-colors">List Your Tour</Link></li>
              <li><Link href="/host/login" className="text-zinc-500 hover:text-zinc-900 text-sm transition-colors">Partner Login</Link></li>
            </ul>
          </div>

          {/* Column 4: Contact */}
          <div className="min-w-0">
            <h3 className="font-bold text-zinc-900 mb-2 md:mb-4">Contact</h3>
            <ul className="space-y-1.5 md:space-y-3">
              <li>
                <a href="mailto:info@islandfull.com" className="flex min-w-0 flex-col leading-tight text-sm text-zinc-500 transition-colors hover:text-zinc-900 md:flex-row md:flex-wrap md:items-baseline md:gap-x-2 md:leading-normal">
                  <span className="font-medium text-zinc-700">Email</span>
                  <span className="break-all">info@islandfull.com</span>
                </a>
              </li>
              <li>
                <a href="https://wa.me/447342573235" target="_blank" rel="noopener noreferrer" className="flex min-w-0 flex-col leading-tight text-sm text-zinc-500 transition-colors hover:text-zinc-900 md:flex-row md:flex-wrap md:items-baseline md:gap-x-2 md:leading-normal">
                  <span className="font-medium text-zinc-700">WhatsApp</span>
                  <span>+44 7342 573235</span>
                </a>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Bar: Copyright & Settings */}
        <div className="pt-5 md:pt-8 border-t border-zinc-200 flex flex-col md:flex-row items-center justify-between gap-2 md:gap-4">
          <p className="text-zinc-500 text-sm">
            © 2026 IslandFull, Inc. All rights reserved.
          </p>
          <div className="flex items-center gap-6">
            <button className="flex items-center gap-2 text-zinc-700 hover:text-zinc-900 font-medium text-sm transition-colors">
              <Globe className="w-4 h-4" />
              English (US)
            </button>
            <button className="text-zinc-700 hover:text-zinc-900 font-medium text-sm transition-colors">
              $ USD
            </button>
            <button className="text-zinc-700 hover:text-zinc-900 font-medium text-sm transition-colors">
              Rs LKR
            </button>
          </div>
        </div>
      </div>
    </footer>
  )
}
