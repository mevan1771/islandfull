"use client"

import type { ReactNode } from "react"

/** Native browser scrolling. Do not intercept wheel — that feels sticky vs Airbnb. */
export function SmoothScrollProvider({ children }: { children: ReactNode }) {
  return <>{children}</>
}
