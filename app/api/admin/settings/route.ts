import { NextRequest, NextResponse } from "next/server"
import { verifyToken } from "@/lib/auth/jwt"
import {connectDB} from "@/lib/db/mongodb"
import Settings from "@/models/settings"

function isAdminAuthed(req: NextRequest) {
  const token = req.cookies.get("admin_token")?.value
  if (!token) return false
  return !!verifyToken(token)
}

// Public GET — quiz/events pages read this
export async function GET() {
  const conn = await connectDB()
  if (!conn) {
    return NextResponse.json({
      quizEnabled: false,
      eventsEnabled: true,
      registeredUsersDisplayCount: 0,
    })
  }
  // findOneAndUpdate with upsert ensures the document exists
  const settings = await Settings.findOneAndUpdate(
    { key: "global" },
    { $setOnInsert: { key: "global" } },
    { upsert: true, new: true }
  )
  return NextResponse.json({
    quizEnabled: settings.quizEnabled,
    eventsEnabled: settings.eventsEnabled,
    registeredUsersDisplayCount: settings.registeredUsersDisplayCount ?? 0,
  })
}

// Admin-only PUT — admin page saves settings
export async function PUT(req: NextRequest) {
  if (!isAdminAuthed(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }
  const conn = await connectDB()
  if (!conn) {
    return NextResponse.json({ error: "Database offline" }, { status: 503 })
  }
  const { quizEnabled, eventsEnabled, registeredUsersDisplayCount } = await req.json()
  const settings = await Settings.findOneAndUpdate(
    { key: "global" },
    { $set: { quizEnabled, eventsEnabled, registeredUsersDisplayCount } },
    { upsert: true, new: true }
  )
  return NextResponse.json({
    quizEnabled: settings.quizEnabled,
    eventsEnabled: settings.eventsEnabled,
    registeredUsersDisplayCount: settings.registeredUsersDisplayCount ?? 0,
  })
}
