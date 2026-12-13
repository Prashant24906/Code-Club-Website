import { assertFails, assertSucceeds, initializeTestEnvironment, RulesTestEnvironment } from "@firebase/rules-unit-testing";
import { doc, getDoc, getDocs, collection, setDoc, updateDoc, deleteDoc, serverTimestamp } from "firebase/firestore";
import * as fs from "fs";

let testEnv: RulesTestEnvironment;

export async function runDirtyDozenSecurityAudit() {
  testEnv = await initializeTestEnvironment({
    projectId: "gen-lang-client-0503540729",
    firestore: {
      rules: fs.readFileSync("firestore.rules", "utf8"),
    },
  });

  const unverifiedAdminCtx = testEnv.authenticatedContext("spoofUid", {
    email: "rajfulsundar18@gmail.com",
    email_verified: false,
  });
  const studentCtx = testEnv.authenticatedContext("student1", {
    email: "student1@example.com",
    email_verified: true,
  });
  const adminCtx = testEnv.authenticatedContext("admin1", {
    email: "rajfulsundar18@gmail.com",
    email_verified: true,
  });

  // Seed legitimate event & quiz as verified admin
  await assertSucceeds(
    setDoc(doc(adminCtx.firestore(), "events", "ev1"), {
      title: "CoDE Hack",
      date: "2026-10-10",
      description: "Campus hackathon",
      createdBy: "admin1",
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    })
  );

  // 1. Unverified Admin Email Spoof
  await assertFails(
    setDoc(doc(unverifiedAdminCtx.firestore(), "events", "evSpoof"), {
      title: "Spoof",
      date: "2026-10-10",
      description: "Spoof",
      createdBy: "spoofUid",
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    })
  );

  // 2. Self-Assigned Admin Role on user profile
  await assertFails(
    setDoc(doc(studentCtx.firestore(), "users", "student1"), {
      uid: "student1",
      email: "student1@example.com",
      username: "student1",
      role: "admin",
      isAdmin: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    })
  );

  // 3. Shadow Field Injection
  await assertFails(
    setDoc(doc(adminCtx.firestore(), "communities", "cShadow"), {
      id: "cShadow",
      name: "Web",
      description: "Web devs",
      color: "#38bdf8",
      members: "50+",
      tags: ["React"],
      whatsappLink: "https://chat.whatsapp.com/abc",
      isMain: false,
      iconName: "Code2",
      ghostField: true,
      createdBy: "admin1",
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    })
  );

  // 4. ID Poisoning
  await assertFails(
    setDoc(doc(adminCtx.firestore(), "events", "bad id with spaces!"), {
      title: "Bad",
      date: "2026-10-10",
      description: "Bad",
      createdBy: "admin1",
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    })
  );

  // 5. Cross-User PII Read
  await assertFails(getDoc(doc(studentCtx.firestore(), "users", "otherUser")));
  await assertFails(getDocs(collection(studentCtx.firestore(), "users")));

  // 6. Unverified Write
  await assertFails(
    setDoc(doc(unverifiedAdminCtx.firestore(), "contacts", "c1"), {
      ownerId: "spoofUid",
      firstName: "A",
      lastName: "B",
      email: "a@b.com",
      subject: "Hi",
      message: "Hello",
      createdAt: serverTimestamp(),
    })
  );

  // 7. Orphaned Registration
  await assertFails(
    setDoc(doc(studentCtx.firestore(), "events", "missingEvent", "registrations", "r1"), {
      eventId: "missingEvent",
      ownerId: "student1",
      name: "Student One",
      email: "student1@example.com",
      createdAt: serverTimestamp(),
    })
  );

  // 8. Registration Identity Spoof
  await assertFails(
    setDoc(doc(studentCtx.firestore(), "events", "ev1", "registrations", "r2"), {
      eventId: "ev1",
      ownerId: "victimUid",
      name: "Student One",
      email: "student1@example.com",
      createdAt: serverTimestamp(),
    })
  );

  // 9. Quiz Score Out-of-Bounds / Forged Timestamp
  await assertFails(
    setDoc(doc(studentCtx.firestore(), "quizResults", "qr1"), {
      quizId: "qMissing",
      quizTitle: "Fake",
      ownerId: "student1",
      name: "Student One",
      score: 99,
      total: 5,
      timeTaken: 10,
      completedAt: new Date().toISOString(),
      createdAt: new Date("2020-01-01"),
    })
  );

  // 10. Non-Admin Delete of Another Registration
  await assertFails(
    deleteDoc(doc(studentCtx.firestore(), "events", "ev1", "registrations", "otherReg"))
  );

  // 11. Unbounded Array Exhaustion
  await assertFails(
    setDoc(doc(adminCtx.firestore(), "communities", "cBig"), {
      id: "cBig",
      name: "Big",
      description: "Big",
      color: "#38bdf8",
      members: "10+",
      tags: Array.from({ length: 25 }, (_, i) => `tag${i}`),
      whatsappLink: "https://chat.whatsapp.com/abc",
      isMain: false,
      iconName: "Code2",
      createdBy: "admin1",
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    })
  );

  // 12. Contact Messages Scraping
  await assertFails(getDocs(collection(studentCtx.firestore(), "contacts")));

  // Verify legitimate owner update fails when trying to mutate immutable uid/createdAt
  await assertSucceeds(
    setDoc(doc(studentCtx.firestore(), "users", "student1"), {
      uid: "student1",
      email: "student1@example.com",
      username: "student1",
      fullName: "Student One",
      year: "TY",
      department: "CS",
      division: "A",
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    })
  );
  await assertFails(
    updateDoc(doc(studentCtx.firestore(), "users", "student1"), {
      uid: "hijackedUid",
      updatedAt: serverTimestamp(),
    })
  );

  await testEnv.cleanup();
}
