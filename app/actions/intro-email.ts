"use server"

import React from "react"
import { revalidatePath } from "next/cache"
import { Resend } from "resend"
import { render } from "@react-email/components"
import { createClient } from "@/utils/supabase/server"
import { supabaseAdmin } from "@/lib/supabase"
import { IntroIslandFullEmail } from "@/components/emails/IntroIslandFullEmail"

export type IntroEmailSend = {
  id: string
  first_name: string
  to_email: string
  created_at: string
}

const LIVE = "https://islandfull.com"
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

async function requireStaff() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return false

  const { data: roleData } = await supabase.from("user_roles").select("role").eq("user_id", user.id).single()
  const { data: profileData } = await supabase.from("users").select("role").eq("id", user.id).single()
  const role = (roleData?.role || profileData?.role || "").toLowerCase()
  return ["admin", "staff"].includes(role)
}

export async function sendIntroEmail(input: { firstName: string; toEmail: string }) {
  try {
    const allowed = await requireStaff()
    if (!allowed) return { success: false, error: "Unauthorized" }

    const firstName = (input.firstName || "").trim()
    const toEmail = (input.toEmail || "").trim().toLowerCase()
    if (!firstName) return { success: false, error: "Enter the client's name." }
    if (!EMAIL_RE.test(toEmail)) return { success: false, error: "Enter a valid email." }

    const html = await render(
      React.createElement(IntroIslandFullEmail, {
        firstName,
        assetBase: LIVE,
        sendId: `${Date.now()}-${toEmail}`,
      })
    )

    const resend = new Resend(process.env.RESEND_API_KEY)
    const staffClient = await createClient()
    const {
      data: { user },
    } = await staffClient.auth.getUser()
    const { error } = await resend.emails.send({
      from: "IslandFull <info@islandfull.com>",
      replyTo: "info@islandfull.com",
      to: [toEmail],
      subject: "IslandFull — tours and private transport in Sri Lanka",
      html,
    })

    if (error) {
      console.error("Intro email Resend error:", error)
      return { success: false, error: error.message || "Failed to send." }
    }

    const row = {
      first_name: firstName,
      to_email: toEmail,
      sent_by: user?.id || null,
    }
    let { error: logError } = await supabaseAdmin.from("intro_email_sends").insert(row)
    if (logError) {
      const staffLog = await staffClient.from("intro_email_sends").insert(row)
      logError = staffLog.error
    }
    if (logError) console.error("Intro email log error:", logError)
    revalidatePath("/admin/intro-email")

    return { success: true }
  } catch (err: unknown) {
    console.error("Failed to send intro email:", err)
    return { success: false, error: err instanceof Error ? err.message : "Failed to send." }
  }
}

export async function listIntroEmailSends(): Promise<IntroEmailSend[]> {
  const allowed = await requireStaff()
  if (!allowed) return []

  let { data, error } = await supabaseAdmin
    .from("intro_email_sends")
    .select("id, first_name, to_email, created_at")
    .order("created_at", { ascending: false })
    .limit(200)

  if (error) {
    const supabase = await createClient()
    const fallback = await supabase
      .from("intro_email_sends")
      .select("id, first_name, to_email, created_at")
      .order("created_at", { ascending: false })
      .limit(200)
    data = fallback.data
    error = fallback.error
  }

  if (error) {
    console.error("Intro email log fetch error:", error)
    return []
  }

  return (data || []) as IntroEmailSend[]
}
