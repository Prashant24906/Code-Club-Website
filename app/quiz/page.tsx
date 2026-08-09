"use client"

import { useState, useEffect, useRef, useCallback } from "react"
import { gsap } from "gsap"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Brain, Trophy, Clock, Users, Play, Medal, Crown, Timer } from "lucide-react"
import { ParticleBackground } from "@/components/layout/particle-background"
import { Navbar } from "@/components/layout/navbar"
import { PageHero } from "@/components/layout/page-hero"

type Option = { id: string; text: string; isCorrect: boolean }
type Question = { id: string; text: string; options: Option[] }
type Quiz = { _id?: string; id?: string; title: string; description?: string; questions: Question[] }
type LeaderboardEntry = {
  _id: string
  name: string
  score: number
  total: number
  timeTaken: number
  completedAt: string
}

function formatTime(seconds: number) {
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  return m > 0 ? `${m}m ${s}s` : `${s}s`
}

export default function QuizPage() {
  const [quizEnabled, setQuizEnabled] = useState(false)
  const [showRegistration, setShowRegistration] = useState(false)
  const [showQuiz, setShowQuiz] = useState(false)
  const [currentQuestion, setCurrentQuestion] = useState(0)
  const [showResults, setShowResults] = useState(false)
  const [quizzes, setQuizzes] = useState<Quiz[]>([])
  const [selectedQuiz, setSelectedQuiz] = useState<Quiz | null>(null)
  const [userAnswers, setUserAnswers] = useState<number[]>([])
  const [score, setScore] = useState<number>(0)
  const [loading, setLoading] = useState<boolean>(false)
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([])
  const [leaderboardLoading, setLeaderboardLoading] = useState(false)
  const [myRank, setMyRank] = useState<number | null>(null)

  // Timer
  const [elapsed, setElapsed] = useState(0)
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)

  // Registration
  const [regName, setRegName] = useState("")

  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    fetch("/api/admin/settings")
      .then((r) => r.json())
      .then((data) => setQuizEnabled(data.quizEnabled ?? false))
      .catch(() => setQuizEnabled(false))
  }, [])

  useEffect(() => {
    async function fetchQuizzes() {
      setLoading(true)
      try {
        const res = await fetch("/api/quiz")
        const data = await res.json()
        setQuizzes(
          data.reverse().map((q: any) => ({
            _id: q._id,
            id: q._id || q.id,
            title: q.title,
            description: q.description,
            questions: q.questions || [],
          }))
        )
      } catch {}
      setLoading(false)
    }
    fetchQuizzes()
  }, [])

  useEffect(() => {
    if (containerRef.current) {
      gsap.fromTo(
        containerRef.current,
        { opacity: 0, y: 50 },
        { opacity: 1, y: 0, duration: 0.8, ease: "power3.out" }
      )
    }
  }, [quizEnabled, showRegistration, showQuiz, showResults])

  // Start timer when quiz begins
  useEffect(() => {
    if (showQuiz) {
      setElapsed(0)
      timerRef.current = setInterval(() => setElapsed((e) => e + 1), 1000)
    } else {
      if (timerRef.current) clearInterval(timerRef.current)
    }
    return () => { if (timerRef.current) clearInterval(timerRef.current) }
  }, [showQuiz])

  const fetchLeaderboard = useCallback(async (quizId: string) => {
    setLeaderboardLoading(true)
    try {
      const res = await fetch(`/api/quiz-results?quizId=${quizId}`)
      const data = await res.json()
      setLeaderboard(data)
    } catch {}
    setLeaderboardLoading(false)
  }, [])

  const handleStartQuiz = () => {
    setShowRegistration(false)
    setShowQuiz(true)
    setCurrentQuestion(0)
    setShowResults(false)
    setUserAnswers([])
    setScore(0)
  }

  const handleNextQuestion = async () => {
    if (!selectedQuiz) return
    if (currentQuestion < selectedQuiz.questions.length - 1) {
      setCurrentQuestion(currentQuestion + 1)
    } else {
      // Calculate final score
      let correct = 0
      selectedQuiz.questions.forEach((q, i) => {
        const correctIdx = q.options.findIndex((o) => o.isCorrect)
        if (userAnswers[i] === correctIdx) correct++
      })
      // Stop timer
      if (timerRef.current) clearInterval(timerRef.current)

      const finalScore = correct
      const timeTaken = elapsed + 1 // capture final second
      setScore(finalScore)
      setShowResults(true)
      setShowQuiz(false)

      // Submit result
      const quizId = selectedQuiz._id || selectedQuiz.id || ""
      try {
        await fetch("/api/quiz-results", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            quizId,
            quizTitle: selectedQuiz.title,
            name: regName,
            score: finalScore,
            total: selectedQuiz.questions.length,
            timeTaken,
          }),
        })
      } catch {}

      // Fetch updated leaderboard
      await fetchLeaderboard(quizId)

      // Find my rank (after re-fetch so my entry is included)
      // rank is determined by position in sorted leaderboard
    }
  }

  // Compute rank from leaderboard for current user's result
  useEffect(() => {
    if (showResults && leaderboard.length > 0 && selectedQuiz) {
      // Find the user's most recent entry (last submitted)
      const myEntry = leaderboard.find((e) => e.name === regName)
      if (myEntry) {
        const rank = leaderboard.findIndex((e) => e._id === myEntry._id) + 1
        setMyRank(rank)
      }
    }
  }, [leaderboard, showResults, regName, selectedQuiz])

  const handleSelectOption = (idx: number) => {
    setUserAnswers((prev) => {
      const arr = [...prev]
      arr[currentQuestion] = idx
      return arr
    })
  }

  const handleReset = () => {
    setShowResults(false)
    setShowQuiz(false)
    setShowRegistration(false)
    setSelectedQuiz(null)
    setRegName("")
    setLeaderboard([])
    setMyRank(null)
    setElapsed(0)
  }

  // ── Quiz disabled state ────────────────────────────────────────────────────
  if (!quizEnabled) {
    return (
      <main className="relative min-h-screen">
        <ParticleBackground />
        <Navbar />
        <div className="pt-20">
          <PageHero
            title="Test Your"
            highlight="Skills"
            subtitle="Participate in our regular coding quizzes and see where you stand."
            badge="Quiz"
          />
          <div className="container mx-auto px-4 pb-20">
            <div ref={containerRef} className="max-w-2xl mx-auto text-center mt-8">
              <div className="glass-card rounded-3xl p-12">
                <Brain className="h-16 w-16 text-gray-500 mx-auto mb-6" />
                <h1 className="text-4xl font-bold mb-4 text-foreground">Quiz Section</h1>
                <p className="text-muted-foreground text-lg mb-6">
                  The quiz section is currently not available. Please check back later.
                </p>
                <div className="text-sm text-muted-foreground">Quiz access is controlled by the admin panel.</div>
              </div>
            </div>
          </div>
        </div>
      </main>
    )
  }

  // ── Main quiz flow ─────────────────────────────────────────────────────────
  return (
    <main className="relative min-h-screen">
      <ParticleBackground />
      <Navbar />
      <div className="pt-20">
        <PageHero
          title="Test Your"
          highlight="Skills"
          subtitle="Participate in our regular coding quizzes and see where you stand."
          badge="Quiz"
        />
        <div className="container mx-auto px-4 pb-20">
          <div ref={containerRef} className="max-w-6xl mx-auto mt-8">

            {/* ── Landing / quiz list ──────────────────────────────────── */}
            {!showRegistration && !showQuiz && !showResults && !selectedQuiz && (
              <div className="grid grid-cols-1 lg:grid-cols-5 gap-8 items-start">

                {/* Left: feature highlights */}
                <div className="lg:col-span-2 glass-card rounded-2xl p-8 sticky top-28">
                  <h3 className="text-2xl font-bold mb-2 text-foreground">Test Your Knowledge</h3>
                  <p className="text-muted-foreground text-sm mb-8">Pick a quiz from the list and compete for the top spot on the leaderboard.</p>
                  <div className="space-y-5">
                    {[
                      { icon: Clock,  text: "Timed",       sub: "Every second counts toward your rank" },
                      { icon: Brain,  text: "MCQ Format",  sub: "Multiple-choice questions" },
                      { icon: Trophy, text: "Results",     sub: "Instant score after you finish" },
                      { icon: Users,  text: "Leaderboard", sub: "See how you compare to others" },
                    ].map(({ icon: Icon, text, sub }) => (
                      <div key={text} className="flex items-start gap-3">
                        <div
                          className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 mt-0.5"
                          style={{ background: "rgba(168,85,247,0.15)", border: "1px solid rgba(168,85,247,0.25)" }}
                        >
                          <Icon className="h-4 w-4 text-purple-400" />
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-foreground">{text}</p>
                          <p className="text-xs text-muted-foreground">{sub}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Right: quiz cards */}
                <div className="lg:col-span-3 space-y-4">
                  <div className="flex items-center justify-between mb-2">
                    <h4 className="text-lg font-bold text-foreground">
                      Available Quizzes
                      {!loading && (
                        <span className="ml-2 text-sm font-normal text-muted-foreground">
                          ({quizzes.length})
                        </span>
                      )}
                    </h4>
                  </div>

                  {loading && (
                    <div className="glass-card rounded-2xl p-12 text-center">
                      <div className="w-8 h-8 border-4 border-purple-500 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
                      <p className="text-muted-foreground text-sm">Loading quizzes…</p>
                    </div>
                  )}

                  {!loading && quizzes.length === 0 && (
                    <div className="glass-card rounded-2xl p-12 text-center">
                      <Brain className="h-12 w-12 text-gray-500 mx-auto mb-4" />
                      <p className="font-semibold text-foreground mb-1">No quizzes available</p>
                      <p className="text-muted-foreground text-sm">Check back later — an admin will publish quizzes soon.</p>
                    </div>
                  )}

                  {!loading && quizzes.map((quiz, idx) => (
                    <div
                      key={quiz._id || quiz.id}
                      className="glass-card rounded-2xl p-6 border border-white/5 hover:border-purple-500/30 transition-all duration-200 group"
                    >
                      <div className="flex items-start gap-4">
                        {/* Number badge */}
                        <div
                          className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0 font-black text-lg"
                          style={{ background: "rgba(168,85,247,0.15)", border: "1px solid rgba(168,85,247,0.3)", color: "#a855f7" }}
                        >
                          {idx + 1}
                        </div>

                        <div className="flex-1 min-w-0">
                          <h5 className="font-bold text-foreground text-base group-hover:text-purple-300 transition-colors truncate">
                            {quiz.title}
                          </h5>
                          {quiz.description && (
                            <p className="text-sm text-muted-foreground mt-0.5 line-clamp-2">{quiz.description}</p>
                          )}
                          <div className="flex items-center gap-3 mt-2">
                            <span className="flex items-center gap-1 text-xs text-muted-foreground">
                              <Brain className="h-3 w-3" />
                              {quiz.questions.length} question{quiz.questions.length !== 1 ? "s" : ""}
                            </span>
                            <span className="flex items-center gap-1 text-xs text-muted-foreground">
                              <Clock className="h-3 w-3" />
                              Timed
                            </span>
                          </div>
                        </div>

                        <Button
                          onClick={() => {
                            setSelectedQuiz(quiz)
                            setShowRegistration(true)
                          }}
                          disabled={quiz.questions.length === 0}
                          size="sm"
                          className="shrink-0 bg-gradient-to-r from-purple-600 to-blue-600 hover:shadow-lg hover:shadow-purple-500/20 transition-all"
                        >
                          <Play className="h-3.5 w-3.5 mr-1.5" />
                          Start
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* ── Registration step ────────────────────────────────────── */}
            {showRegistration && selectedQuiz && (
              <div className="max-w-md mx-auto">
                <Card className="glass-card p-8">
                  <div className="text-center mb-6">
                    <div
                      className="w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4"
                      style={{ background: "rgba(168,85,247,0.15)", border: "1px solid rgba(168,85,247,0.3)" }}
                    >
                      <Brain className="h-8 w-8 text-purple-400" />
                    </div>
                    <h3 className="text-2xl font-bold text-foreground">{selectedQuiz.title}</h3>
                    <p className="text-sm text-muted-foreground mt-1">
                      {selectedQuiz.questions.length} questions • timed
                    </p>
                  </div>

                  <div className="mb-6">
                    <label className="block text-sm font-medium text-foreground mb-2">
                      Your Name <span className="text-purple-400">*</span>
                    </label>
                    <input
                      type="text"
                      value={regName}
                      onChange={(e) => setRegName(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && regName.trim() && handleStartQuiz()}
                      placeholder="Enter your full name"
                      className="w-full glass rounded-lg px-4 py-3 text-foreground placeholder-muted-foreground bg-background/50 border border-white/10 focus:border-purple-500/50 focus:outline-none transition-colors"
                      autoFocus
                    />
                  </div>

                  <div className="flex gap-4">
                    <Button
                      onClick={handleStartQuiz}
                      disabled={!regName.trim()}
                      className="flex-1 bg-gradient-to-r from-purple-600 to-blue-600 hover:shadow-lg"
                    >
                      <Play className="h-4 w-4 mr-2" />
                      Start Quiz
                    </Button>
                    <Button
                      variant="outline"
                      onClick={() => {
                        setShowRegistration(false)
                        setSelectedQuiz(null)
                      }}
                      className="flex-1"
                    >
                      Cancel
                    </Button>
                  </div>
                </Card>
              </div>
            )}

            {/* ── Quiz in progress ─────────────────────────────────────── */}
            {showQuiz && selectedQuiz && (
              <div className="max-w-2xl mx-auto">
                <Card className="glass-card p-8">
                  {/* Header */}
                  <div className="flex justify-between items-center mb-4">
                    <h3 className="text-xl font-bold text-foreground">
                      Question {currentQuestion + 1}{" "}
                      <span className="text-muted-foreground font-normal">
                        / {selectedQuiz.questions.length}
                      </span>
                    </h3>
                    {/* Live timer */}
                    <div
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-mono font-bold"
                      style={{ background: "rgba(168,85,247,0.15)", color: "#a855f7" }}
                    >
                      <Timer className="h-4 w-4" />
                      {formatTime(elapsed)}
                    </div>
                  </div>

                  {/* Progress bar */}
                  <div className="w-full bg-muted rounded-full h-2 mb-6">
                    <div
                      className="bg-gradient-to-r from-purple-600 to-blue-600 h-2 rounded-full transition-all duration-300"
                      style={{
                        width: `${((currentQuestion + 1) / selectedQuiz.questions.length) * 100}%`,
                      }}
                    />
                  </div>

                  {/* Question */}
                  <h4 className="text-xl mb-6 text-foreground leading-relaxed">
                    {selectedQuiz.questions[currentQuestion].text}
                  </h4>

                  {/* Options */}
                  <div className="space-y-3 mb-8">
                    {selectedQuiz.questions[currentQuestion].options.map((option, index) => (
                      <div
                        key={option.id}
                        onClick={() => handleSelectOption(index)}
                        className={`p-4 rounded-xl cursor-pointer transition-all border hover:scale-[1.01] select-none ${
                          userAnswers[currentQuestion] === index
                            ? "border-purple-500/70 bg-purple-600/15 shadow-[0_0_12px_rgba(168,85,247,0.2)]"
                            : "border-white/10 bg-background/20 hover:bg-background/30 hover:border-white/20"
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <span
                            className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold shrink-0 transition-colors ${
                              userAnswers[currentQuestion] === index
                                ? "bg-purple-600 text-white"
                                : "bg-white/10 text-muted-foreground"
                            }`}
                          >
                            {String.fromCharCode(65 + index)}
                          </span>
                          <span className="text-foreground">{option.text}</span>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="flex justify-between">
                    <Button
                      variant="outline"
                      disabled={currentQuestion === 0}
                      onClick={() => setCurrentQuestion((c) => Math.max(0, c - 1))}
                    >
                      Previous
                    </Button>
                    <Button
                      onClick={handleNextQuestion}
                      className="bg-purple-600 hover:bg-purple-700"
                      disabled={userAnswers[currentQuestion] == null}
                    >
                      {currentQuestion === selectedQuiz.questions.length - 1 ? "Finish" : "Next"}
                    </Button>
                  </div>
                </Card>
              </div>
            )}

            {/* ── Results + Leaderboard ────────────────────────────────── */}
            {showResults && selectedQuiz && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
                {/* Personal result card */}
                <div className="glass-card rounded-2xl p-8 text-center">
                  <Trophy className="h-14 w-14 text-yellow-500 mx-auto mb-4" />
                  <h3 className="text-3xl font-bold mb-1 text-foreground">Quiz Complete!</h3>
                  <p className="text-muted-foreground mb-6">Well done, {regName}!</p>

                  <div className="text-7xl font-black gradient-text mb-2">
                    {selectedQuiz.questions.length > 0
                      ? Math.round((score / selectedQuiz.questions.length) * 100)
                      : 0}
                    %
                  </div>

                  <p className="text-muted-foreground mb-6">
                    {score} / {selectedQuiz.questions.length} correct
                  </p>

                  <div className="grid grid-cols-3 gap-3 mb-6">
                    <div className="glass rounded-xl p-3">
                      <div className="text-2xl font-bold text-green-400">{score}</div>
                      <div className="text-xs text-muted-foreground mt-0.5">Correct</div>
                    </div>
                    <div className="glass rounded-xl p-3">
                      <div className="text-2xl font-bold text-red-400">
                        {selectedQuiz.questions.length - score}
                      </div>
                      <div className="text-xs text-muted-foreground mt-0.5">Wrong</div>
                    </div>
                    <div className="glass rounded-xl p-3">
                      <div className="text-2xl font-bold text-purple-400">{formatTime(elapsed)}</div>
                      <div className="text-xs text-muted-foreground mt-0.5">Time</div>
                    </div>
                  </div>

                  {myRank && (
                    <div
                      className="rounded-xl px-4 py-3 mb-6 text-sm font-semibold"
                      style={{
                        background: "rgba(168,85,247,0.12)",
                        border: "1px solid rgba(168,85,247,0.3)",
                        color: "#c084fc",
                      }}
                    >
                      🏆 You ranked #{myRank} on the leaderboard!
                    </div>
                  )}

                  <Button onClick={handleReset} className="w-full bg-gradient-to-r from-purple-600 to-blue-600 hover:shadow-lg">
                    Take Another Quiz
                  </Button>
                </div>

                {/* Leaderboard card */}
                <div className="glass-card rounded-2xl p-8">
                  <div className="flex items-center gap-2 mb-6">
                    <Crown className="h-6 w-6 text-yellow-400" />
                    <h3 className="text-xl font-bold text-foreground">Leaderboard</h3>
                    <span className="ml-auto text-xs text-muted-foreground">
                      {selectedQuiz.title}
                    </span>
                  </div>

                  {leaderboardLoading ? (
                    <div className="text-center py-12">
                      <div className="w-8 h-8 border-4 border-purple-500 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
                      <p className="text-muted-foreground text-sm">Loading leaderboard…</p>
                    </div>
                  ) : leaderboard.length === 0 ? (
                    <div className="text-center py-12 text-muted-foreground text-sm">
                      No results yet.
                    </div>
                  ) : (
                    <div className="space-y-3 max-h-[420px] overflow-y-auto pr-1">
                      {leaderboard.map((entry, idx) => {
                        const isMe = entry.name === regName
                        const pct =
                          entry.total > 0
                            ? Math.round((entry.score / entry.total) * 100)
                            : 0
                        const rankIcon =
                          idx === 0 ? "🥇" : idx === 1 ? "🥈" : idx === 2 ? "🥉" : null

                        return (
                          <div
                            key={entry._id}
                            className={`flex items-center gap-3 rounded-xl px-4 py-3 transition-all ${
                              isMe
                                ? "border border-purple-500/50 bg-purple-600/10"
                                : "border border-white/5 bg-white/3 hover:bg-white/5"
                            }`}
                          >
                            {/* Rank */}
                            <div className="w-8 text-center shrink-0">
                              {rankIcon ? (
                                <span className="text-xl">{rankIcon}</span>
                              ) : (
                                <span className="text-sm font-bold text-muted-foreground">
                                  #{idx + 1}
                                </span>
                              )}
                            </div>

                            {/* Name */}
                            <div className="flex-1 min-w-0">
                              <p
                                className={`font-semibold text-sm truncate ${
                                  isMe ? "text-purple-300" : "text-foreground"
                                }`}
                              >
                                {entry.name}
                                {isMe && (
                                  <span className="ml-1.5 text-xs text-purple-400">(you)</span>
                                )}
                              </p>
                              <p className="text-xs text-muted-foreground">
                                {entry.score}/{entry.total} • {formatTime(entry.timeTaken)}
                              </p>
                            </div>

                            {/* Score badge */}
                            <div
                              className={`text-sm font-bold px-2.5 py-1 rounded-lg shrink-0 ${
                                pct >= 80
                                  ? "bg-green-500/20 text-green-400"
                                  : pct >= 50
                                  ? "bg-yellow-500/20 text-yellow-400"
                                  : "bg-red-500/20 text-red-400"
                              }`}
                            >
                              {pct}%
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </main>
  )
}
