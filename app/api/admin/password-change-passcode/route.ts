import crypto from "crypto"
import { NextRequest, NextResponse } from "next/server"
import firebaseConfig from "@/firebase-applet-config.json"

const BOOTSTRAPPED_ADMIN_EMAIL = "rajfulsundar18@gmail.com"
const SAFE_ID_REGEX = /^[a-zA-Z0-9_-]{1,128}$/

interface VerifiedAdmin {
  uid: string
  idToken: string
}

function getDatabaseId(): string {
  const dbId = firebaseConfig.firestoreDatabaseId
  return dbId && dbId.trim() ? dbId.trim() : "(default)"
}

function getFirestoreBaseUrl(): string {
  const projectId = encodeURIComponent(firebaseConfig.projectId)
  const databaseId = encodeURIComponent(getDatabaseId())
  return `https://firestore.googleapis.com/v1/projects/${projectId}/databases/${databaseId}`
}

async function verifyAdminRequest(req: NextRequest): Promise<VerifiedAdmin | NextResponse> {
  const authHeader = req.headers.get("authorization") || ""
  const match = /^Bearer\s+(.+)$/i.exec(authHeader.trim())
  const idToken = match?.[1]?.trim()
  if (!idToken) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 })
  }

  const lookupRes = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(firebaseConfig.apiKey)}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ idToken }),
      cache: "no-store",
    }
  )

  if (!lookupRes.ok) {
    return NextResponse.json({ error: "Invalid or expired Firebase session." }, { status: 401 })
  }

  const lookupJson = (await lookupRes.json()) as {
    users?: Array<{ localId?: string; email?: string; emailVerified?: boolean }>
  }
  const fbUser = lookupJson.users?.[0]
  const uid = fbUser?.localId
  if (!uid || !SAFE_ID_REGEX.test(uid)) {
    return NextResponse.json({ error: "Invalid Firebase user identity." }, { status: 401 })
  }

  const isBootstrappedAdmin =
    Boolean(fbUser?.emailVerified) &&
    typeof fbUser?.email === "string" &&
    fbUser.email.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase()

  if (!isBootstrappedAdmin) {
    const adminDocRes = await fetch(`${getFirestoreBaseUrl()}/documents/admins/${encodeURIComponent(uid)}`, {
      method: "GET",
      headers: { Authorization: `Bearer ${idToken}` },
      cache: "no-store",
    })
    if (!adminDocRes.ok) {
      return NextResponse.json({ error: "Admin privileges required." }, { status: 403 })
    }
  }

  return { uid, idToken }
}

async function fetchClaimedPasscodeDoc(idToken: string): Promise<{
  exists: boolean
  salt?: string
  hash?: string
}> {
  const res = await fetch(`${getFirestoreBaseUrl()}/documents/adminSecurity/passcode`, {
    method: "GET",
    headers: { Authorization: `Bearer ${idToken}` },
    cache: "no-store",
  })

  if (res.status === 404) {
    return { exists: false }
  }
  if (!res.ok) {
    throw new Error("Unable to check passcode configuration in Firestore.")
  }

  const doc = (await res.json()) as {
    fields?: {
      salt?: { stringValue?: string }
      hash?: { stringValue?: string }
    }
  }
  return {
    exists: true,
    salt: doc.fields?.salt?.stringValue,
    hash: doc.fields?.hash?.stringValue,
  }
}

export async function GET(req: NextRequest) {
  try {
    const authResult = await verifyAdminRequest(req)
    if (authResult instanceof NextResponse) return authResult

    const envSecret = process.env.ADMIN_PASSWORD_CHANGE_SECRET?.trim()
    if (envSecret) {
      return NextResponse.json({ configured: true, source: "env" })
    }

    const claimed = await fetchClaimedPasscodeDoc(authResult.idToken)
    if (claimed.exists && claimed.salt && claimed.hash) {
      return NextResponse.json({ configured: true, source: "claimed" })
    }

    return NextResponse.json({ configured: false, source: "unclaimed" })
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to inspect passcode status." },
      { status: 500 }
    )
  }
}

export async function POST(req: NextRequest) {
  try {
    const authResult = await verifyAdminRequest(req)
    if (authResult instanceof NextResponse) return authResult

    let body: unknown
    try {
      body = await req.json()
    } catch {
      return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 })
    }

    if (typeof body !== "object" || body === null) {
      return NextResponse.json({ error: "Invalid request payload." }, { status: 400 })
    }

    const { action, passcode } = body as { action?: unknown; passcode?: unknown }
    if (typeof passcode !== "string" || passcode.length === 0 || passcode.length > 128) {
      return NextResponse.json({ error: "Passcode must be between 1 and 128 characters." }, { status: 400 })
    }

    const envSecret = process.env.ADMIN_PASSWORD_CHANGE_SECRET?.trim()

    if (action === "claim") {
      if (envSecret) {
        return NextResponse.json(
          { error: "Change-password passcode is already configured via server environment." },
          { status: 409 }
        )
      }
      if (passcode.length < 6) {
        return NextResponse.json(
          { error: "Passcode must be at least 6 characters." },
          { status: 400 }
        )
      }

      const salt = crypto.randomBytes(16).toString("hex")
      const hash = crypto.scryptSync(passcode, salt, 64).toString("hex")
      const dbId = getDatabaseId()
      const docPath = `projects/${firebaseConfig.projectId}/databases/${dbId}/documents/adminSecurity/passcode`

      const commitRes = await fetch(`${getFirestoreBaseUrl()}/documents:commit`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${authResult.idToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          writes: [
            {
              update: {
                name: docPath,
                fields: {
                  salt: { stringValue: salt },
                  hash: { stringValue: hash },
                  createdBy: { stringValue: authResult.uid },
                },
              },
              updateTransforms: [
                {
                  fieldPath: "createdAt",
                  setToServerValue: "REQUEST_TIME",
                },
              ],
              currentDocument: {
                exists: false,
              },
            },
          ],
        }),
        cache: "no-store",
      })

      if (!commitRes.ok) {
        const errText = await commitRes.text()
        if (commitRes.status === 409 || errText.includes("ALREADY_EXISTS") || errText.includes("FAILED_PRECONDITION")) {
          return NextResponse.json(
            { error: "Change-password passcode has already been claimed." },
            { status: 409 }
          )
        }
        return NextResponse.json({ error: "Failed to save passcode configuration." }, { status: 500 })
      }

      return NextResponse.json({ ok: true }, { status: 201 })
    }

    if (action === "verify") {
      if (envSecret) {
        const expectedDigest = crypto.createHash("sha256").update(envSecret).digest()
        const actualDigest = crypto.createHash("sha256").update(passcode).digest()
        const valid = crypto.timingSafeEqual(expectedDigest, actualDigest)
        if (!valid) {
          return NextResponse.json(
            { valid: false, error: "Invalid change-password passcode." },
            { status: 403 }
          )
        }
        return NextResponse.json({ valid: true })
      }

      const claimed = await fetchClaimedPasscodeDoc(authResult.idToken)
      if (!claimed.exists || !claimed.salt || !claimed.hash) {
        return NextResponse.json(
          { valid: false, error: "Change-password passcode has not been set up yet." },
          { status: 400 }
        )
      }

      const expectedBuf = Buffer.from(claimed.hash, "hex")
      const actualBuf = crypto.scryptSync(passcode, claimed.salt, 64)
      const valid = expectedBuf.length === actualBuf.length && crypto.timingSafeEqual(expectedBuf, actualBuf)

      if (!valid) {
        return NextResponse.json(
          { valid: false, error: "Invalid change-password passcode." },
          { status: 403 }
        )
      }

      return NextResponse.json({ valid: true })
    }

    return NextResponse.json({ error: "Unsupported action." }, { status: 400 })
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to verify passcode." },
      { status: 500 }
    )
  }
}
