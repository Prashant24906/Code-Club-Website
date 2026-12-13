import { connectDB } from "@/lib/db/mongodb";
import QuizResult from "@/models/quiz-result";

// POST /api/quiz-results — save a quiz attempt
export async function POST(request: Request) {
  const conn = await connectDB();
  if (!conn) return new Response(JSON.stringify({ error: "Database offline" }), { status: 503 });
  const data = await request.json();
  const { quizId, quizTitle, name, score, total, timeTaken } = data;

  if (!quizId || !name || score == null || !total || timeTaken == null) {
    return new Response(JSON.stringify({ error: "Missing fields" }), { status: 400 });
  }

  const result = await QuizResult.create({ quizId, quizTitle, name, score, total, timeTaken });
  return new Response(JSON.stringify(result), { status: 201 });
}

// GET /api/quiz-results?quizId=xxx — fetch leaderboard for a quiz
export async function GET(request: Request) {
  const conn = await connectDB();
  if (!conn) return new Response(JSON.stringify([]), { status: 200 });
  const { searchParams } = new URL(request.url);
  const quizId = searchParams.get("quizId");

  const query = quizId ? { quizId } : {};

  // Sort: highest score first, then fastest time (lowest seconds)
  const results = await QuizResult.find(query)
    .sort({ score: -1, timeTaken: 1 })
    .limit(50)
    .lean();

  return new Response(JSON.stringify(results), { status: 200 });
}
