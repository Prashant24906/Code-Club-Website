"use client"

import { initializeApp, getApps, getApp } from "firebase/app"
import { getAuth, GoogleAuthProvider } from "firebase/auth"
import { getFirestore, doc, getDocFromServer } from "firebase/firestore"
import firebaseConfig from "@/firebase-applet-config.json"

const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig)

export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId)
export const auth = getAuth(app)
export const googleProvider = new GoogleAuthProvider()
googleProvider.setCustomParameters({ prompt: "select_account" })

let connectionTested = false

export async function testConnection() {
  if (typeof window === "undefined" || connectionTested) return
  connectionTested = true
  try {
    await getDocFromServer(doc(db, "test", "connection"))
  } catch (error) {
    if (error instanceof Error && error.message.includes("the client is offline")) {
      console.error("Please check your Firebase configuration.")
    }
  }
}

if (typeof window !== "undefined") {
  void testConnection()
}
