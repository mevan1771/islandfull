import Link from "next/link"
import SendIntroEmailForm from "@/components/admin/SendIntroEmailForm"
import { listIntroEmailSends } from "@/app/actions/intro-email"

export const dynamic = "force-dynamic"

function formatSentAt(value: string) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date)
}

export default async function AdminIntroEmailPage() {
  const sends = await listIntroEmailSends()

  return (
    <div className="min-h-screen bg-zinc-50 pt-24 pb-12">
      <div className="max-w-7xl mx-auto px-4">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-zinc-900 tracking-tight">Intro email</h1>
          <p className="mt-1 text-zinc-500">
            Send the one-to-one IslandFull intro to one person. From and replies go to info@islandfull.com.
          </p>
          <p className="mt-2 text-sm text-zinc-500">
            <Link href="/email-preview" className="font-semibold text-rose-600 hover:text-rose-700">
              Preview the email
            </Link>
            {" · "}
            Images load from islandfull.com, so push this design live before sending.
          </p>
        </div>

        <div className="grid gap-6 lg:grid-cols-[minmax(0,24rem)_minmax(0,1fr)] lg:items-start">
          <div className="bg-white rounded-3xl p-8 border border-zinc-200 shadow-sm">
            <SendIntroEmailForm />
          </div>

          <div className="bg-white rounded-3xl p-6 md:p-8 border border-zinc-200 shadow-sm min-w-0">
            <div className="mb-4 flex items-end justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-zinc-900">Send log</h2>
                <p className="mt-0.5 text-sm text-zinc-500">Every intro email sent from this page.</p>
              </div>
              <p className="text-xs font-medium text-zinc-400">{sends.length} sent</p>
            </div>

            {sends.length === 0 ? (
              <p className="text-sm text-zinc-500">Nothing logged yet. Sends from this point on will show up here.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[28rem] text-left text-sm">
                  <thead>
                    <tr className="border-b border-zinc-100 text-xs uppercase tracking-wide text-zinc-400">
                      <th className="pb-2 pr-3 font-semibold">Name</th>
                      <th className="pb-2 pr-3 font-semibold">Email</th>
                      <th className="pb-2 font-semibold">Sent</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sends.map((row) => (
                      <tr key={row.id} className="border-b border-zinc-50 last:border-0">
                        <td className="py-2.5 pr-3 font-medium text-zinc-900">{row.first_name}</td>
                        <td className="py-2.5 pr-3 text-zinc-600 break-all">{row.to_email}</td>
                        <td className="py-2.5 whitespace-nowrap text-zinc-500">{formatSentAt(row.created_at)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
