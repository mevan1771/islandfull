import { create } from "zustand"

type State = {
  category: string
  date: string
  weekend: boolean
  location: string
  setCategory: (category: string) => void
  setDate: (date: string) => void
  setWeekend: (weekend: boolean) => void
  clearWhen: () => void
  setLocation: (location: string) => void
  applySearch: (next: { location?: string; date?: string }) => void
  hydrate: (next: Partial<Pick<State, "category" | "date" | "weekend" | "location">>) => void
}

function writeUrl(state: Pick<State, "category" | "date" | "weekend" | "location">) {
  if (typeof window === "undefined") return
  if (!window.location.pathname.startsWith("/events")) return
  const params = new URLSearchParams(window.location.search)
  if (state.category && state.category !== "all") params.set("category", state.category)
  else params.delete("category")
  if (state.date) params.set("date", state.date)
  else params.delete("date")
  params.delete("day")
  if (state.weekend && !state.date) params.set("when", "weekend")
  else params.delete("when")
  if (state.location) params.set("location", state.location)
  else params.delete("location")
  const q = params.toString()
  const href = q ? `/events?${q}` : "/events"
  window.history.replaceState(window.history.state, "", href)
}

export const useEventBrowseStore = create<State>((set, get) => ({
  category: "all",
  date: "",
  weekend: false,
  location: "",
  setCategory: (category) => {
    const next = { ...get(), category: category || "all" }
    set({ category: next.category })
    writeUrl(next)
  },
  setDate: (date) => {
    const next = { ...get(), date, weekend: false }
    set({ date, weekend: false })
    writeUrl(next)
  },
  setWeekend: (weekend) => {
    const next = { ...get(), weekend, date: weekend ? "" : get().date }
    set({ weekend: next.weekend, date: next.date })
    writeUrl(next)
  },
  clearWhen: () => {
    const next = { ...get(), date: "", weekend: false }
    set({ date: "", weekend: false })
    writeUrl(next)
  },
  setLocation: (location) => {
    const next = { ...get(), location }
    set({ location })
    writeUrl(next)
  },
  applySearch: ({ location, date }) => {
    const current = get()
    const next = {
      ...current,
      location: location ?? current.location,
      date: date ?? current.date,
      weekend: date ? false : current.weekend,
    }
    set({ location: next.location, date: next.date, weekend: next.weekend })
    writeUrl(next)
  },
  hydrate: (partial) => set(partial),
}))
