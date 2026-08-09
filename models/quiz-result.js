import mongoose from "mongoose";

const QuizResultSchema = new mongoose.Schema({
  quizId: { type: String, required: true },
  quizTitle: { type: String, default: "" },
  name: { type: String, required: true },
  score: { type: Number, required: true },
  total: { type: Number, required: true },
  timeTaken: { type: Number, required: true }, // seconds
  completedAt: { type: Date, default: Date.now },
});

export default mongoose.models.QuizResult ||
  mongoose.model("QuizResult", QuizResultSchema);
