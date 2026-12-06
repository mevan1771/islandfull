export function HomeSearchChrome({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative z-10 bg-[#F2F2F2] rounded-b-[1.75rem] md:rounded-b-[2.5rem] shadow-[0_12px_28px_-18px_rgba(15,23,42,0.28)]">
      {children}
      <div
        aria-hidden
        className="pointer-events-none h-5 md:h-7 rounded-b-[1.75rem] md:rounded-b-[2.5rem] bg-gradient-to-b from-[#F2F2F2] to-white"
      />
    </div>
  )
}
