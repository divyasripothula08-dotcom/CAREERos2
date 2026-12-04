import { useState } from "react";
import { BookOpen, CheckCircle2, Circle, ExternalLink, Loader2, Sparkles } from "lucide-react";
import { useCareer } from "../context/CareerContext";
import { LearningResource, QuizQuestion, StudySprint } from "../types/career";
import { postJson } from "../utils/api";

const FORMAT_FILTERS: Array<"All" | LearningResource["format"]> = [
  "All",
  "Course",
  "YouTube",
  "Documentation",
  "Coding Practice",
];

export function LearnModule() {
  const {
    profile,
    roadmap,
    learningResources,
    toggleResourceCompleted,
    studySprint,
    setStudySprint,
    updateSkillLevel,
    updateProfile,
  } = useCareer();

  const [formatFilter, setFormatFilter] = useState<"All" | LearningResource["format"]>("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [focusSkill, setFocusSkill] = useState(
    profile.weaknesses[0] || profile.skills[0]?.name || "PostgreSQL & SQL"
  );

  const [loadingPlan, setLoadingPlan] = useState(false);
  const [loadingQuiz, setLoadingQuiz] = useState(false);
  const [quizQuestions, setQuizQuestions] = useState<QuizQuestion[]>([]);
  const [quizSkill, setQuizSkill] = useState("");
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const nextRoadmapSkills = Array.from(
    new Set(
      roadmap.phases
        .flatMap((p) => p.milestones)
        .filter((m) => !m.completed)
        .map((m) => m.skillTag)
    )
  ).slice(0, 4);

  const filteredResources = learningResources.filter((res) => {
    const matchesFormat = formatFilter === "All" || res.format === formatFilter;
    const matchesSearch =
      !searchQuery.trim() ||
      res.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      res.skillTag.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesFormat && matchesSearch;
  });

  const generateStudyPlan = async () => {
    setLoadingPlan(true);
    setError(null);
    try {
      const data = await postJson<StudySprint>("/api/learn/study-plan", {
        profile,
        focusSkill,
        hoursPerWeek: profile.weeklyStudyHours,
      });
      if (data.sessions?.length) {
        setStudySprint(data);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to generate study plan.");
    } finally {
      setLoadingPlan(false);
    }
  };

  const generateQuiz = async (skillToTest: string) => {
    setLoadingQuiz(true);
    setError(null);
    setQuizSubmitted(false);
    setSelectedAnswers({});
    try {
      const data = await postJson<{ skill: string; questions: QuizQuestion[] }>("/api/learn/quiz", {
        skill: skillToTest,
        level: profile.academicYear === "1st Year" ? "Beginner" : "Intermediate",
      });
      if (data.questions?.length) {
        setQuizQuestions(data.questions);
        setQuizSkill(data.skill || skillToTest);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to generate quiz.");
    } finally {
      setLoadingQuiz(false);
    }
  };

  const submitQuiz = () => {
    if (!quizQuestions.length) return;
    setQuizSubmitted(true);
    const correctCount = quizQuestions.filter(
      (q) => selectedAnswers[q.id] === q.correctIndex
    ).length;
    const percent = Math.round((correctCount / quizQuestions.length) * 100);
    const existing = profile.skills.find((s) => s.name.toLowerCase() === quizSkill.toLowerCase());
    const nextLevel = Math.max(existing?.level ?? 40, Math.min(98, Math.round((existing?.level ?? 45) * 0.4 + percent * 0.65)));
    updateSkillLevel(quizSkill, nextLevel, percent >= 75);
    updateProfile({ streakDays: profile.streakDays + 1 });
  };

  const quizScore = quizQuestions.filter((q) => selectedAnswers[q.id] === q.correctIndex).length;

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">AI Learning Hub</h1>
          <p className="text-sm text-slate-600 mt-1">
            Close skill gaps identified by your roadmap with curated resources, weekly study sprints, and diagnostic quizzes.
          </p>
        </div>
        <div className="text-xs text-slate-500 font-mono tabular-nums">
          Learning Streak: <span className="font-semibold text-slate-900">{profile.streakDays} days</span> ·{" "}
          {learningResources.filter((r) => r.completed).length}/{learningResources.length} completed
        </div>
      </div>

      {/* Recommended Learn Next Strip */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Recommended Next From Your Roadmap</h2>
            <p className="text-xs text-slate-500">
              Select a priority gap skill to generate a 7-day study sprint or run a diagnostic quiz.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={focusSkill}
              onChange={(e) => setFocusSkill(e.target.value)}
              className="px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
            >
              {Array.from(new Set([...nextRoadmapSkills, ...profile.skills.map((s) => s.name)])).map((sk) => (
                <option key={sk} value={sk}>
                  {sk}
                </option>
              ))}
            </select>
            <button
              type="button"
              disabled={loadingPlan}
              onClick={generateStudyPlan}
              className="px-4 py-2 text-xs font-medium bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-60 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              {loadingPlan ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
              Generate 7-Day Study Sprint
            </button>
            <button
              type="button"
              disabled={loadingQuiz}
              onClick={() => generateQuiz(focusSkill)}
              className="px-4 py-2 text-xs font-medium bg-slate-900 text-white rounded-lg hover:bg-slate-800 disabled:opacity-60 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              {loadingQuiz ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <BookOpen className="w-3.5 h-3.5" />}
              Take Skill Quiz
            </button>
          </div>
        </div>

        {error && (
          <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-4 py-2.5">
            {error}
          </p>
        )}

        {/* Skill Mastery Matrix */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2">
          {profile.skills.slice(0, 8).map((sk) => (
            <div key={sk.name} className="border border-slate-200 rounded-lg p-3.5 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-900 truncate">{sk.name}</span>
                <span className="text-xs font-mono tabular-nums text-slate-700">{sk.level}%</span>
              </div>
              <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full ${
                    sk.level >= 75 ? "bg-emerald-600" : sk.level >= 50 ? "bg-blue-600" : "bg-amber-600"
                  }`}
                  style={{ width: `${sk.level}%` }}
                />
              </div>
              <p className="text-xs text-slate-500">
                {sk.category} · {sk.verified ? "Quiz Verified" : "In Progress"}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* AI Study Sprint View */}
      {studySprint && (
        <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-6 py-4 bg-slate-50 border-b border-slate-200">
            <h2 className="text-base font-semibold text-slate-900">
              7-Day Study Sprint: {studySprint.focusTopic}
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">{studySprint.weeklyGoal}</p>
          </div>
          <div className="divide-y divide-slate-200">
            {studySprint.sessions.map((s) => (
              <div key={`${s.day}-${s.topic}`} className="px-6 py-3.5 grid grid-cols-1 md:grid-cols-12 gap-2 items-center">
                <span className="md:col-span-2 text-xs font-mono font-semibold text-slate-900">{s.day}</span>
                <div className="md:col-span-4">
                  <p className="text-sm font-medium text-slate-900">{s.topic}</p>
                  <p className="text-xs text-slate-500">{s.format}</p>
                </div>
                <p className="md:col-span-5 text-xs text-slate-600">{s.task}</p>
                <span className="md:col-span-1 text-xs font-mono tabular-nums text-slate-500 md:text-right">
                  {s.durationMinutes}m
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Interactive Diagnostic Quiz */}
      {quizQuestions.length > 0 && (
        <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div className="flex items-center justify-between gap-4 border-b border-slate-200 pb-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Diagnostic Quiz: {quizSkill}</h2>
              <p className="text-xs text-slate-500">Score 75%+ to verify this skill on your CareerOS profile.</p>
            </div>
            {quizSubmitted && (
              <p className="text-sm font-mono tabular-nums font-semibold text-blue-600">
                Score: {quizScore}/{quizQuestions.length} ({Math.round((quizScore / quizQuestions.length) * 100)}%)
              </p>
            )}
          </div>

          <div className="space-y-5">
            {quizQuestions.map((q, idx) => (
              <div key={q.id} className="space-y-2.5">
                <p className="text-sm font-medium text-slate-900">
                  {idx + 1}. {q.prompt}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {q.options.map((opt, optIdx) => {
                    const selected = selectedAnswers[q.id] === optIdx;
                    const isCorrect = q.correctIndex === optIdx;
                    let style = "border-slate-200 hover:bg-slate-50 text-slate-700";
                    if (quizSubmitted) {
                      if (isCorrect) style = "border-emerald-600 bg-emerald-50 text-emerald-900 font-medium";
                      else if (selected) style = "border-red-500 bg-red-50 text-red-900";
                    } else if (selected) {
                      style = "border-blue-600 bg-blue-50 text-blue-900 font-medium";
                    }
                    return (
                      <button
                        key={optIdx}
                        type="button"
                        disabled={quizSubmitted}
                        onClick={() => setSelectedAnswers((prev) => ({ ...prev, [q.id]: optIdx }))}
                        className={`text-left px-3.5 py-2.5 text-xs border rounded-lg transition-colors ${style}`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
                {quizSubmitted && (
                  <p className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-lg px-3.5 py-2">
                    {q.explanation}
                  </p>
                )}
              </div>
            ))}
          </div>

          {!quizSubmitted && (
            <button
              type="button"
              onClick={submitQuiz}
              className="px-4 py-2 text-sm font-medium bg-blue-600 text-white rounded-lg hover:bg-blue-700"
            >
              Grade Quiz & Update Skill Mastery
            </button>
          )}
        </section>
      )}

      {/* Curated Resources & Practice Directory */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto">
            {FORMAT_FILTERS.map((fmt) => (
              <button
                key={fmt}
                type="button"
                onClick={() => setFormatFilter(fmt)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  formatFilter === fmt
                    ? "bg-white text-slate-900 shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {fmt}
              </button>
            ))}
          </div>

          <input
            type="text"
            placeholder="Filter by topic or resource..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="px-3.5 py-1.5 text-sm border border-slate-200 rounded-lg w-full lg:w-64 focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
        </div>

        <div className="divide-y divide-slate-200">
          {filteredResources.map((res) => (
            <div key={res.id} className="px-6 py-4 flex items-center justify-between gap-4 hover:bg-slate-50/70">
              <div className="flex items-start gap-3 min-w-0">
                <button
                  type="button"
                  onClick={() => toggleResourceCompleted(res.id)}
                  className="mt-0.5 text-slate-400 hover:text-blue-600 shrink-0"
                  aria-label={`Mark ${res.title} completed`}
                >
                  {res.completed ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                  ) : (
                    <Circle className="w-5 h-5" />
                  )}
                </button>
                <div className="min-w-0">
                  <p className={`text-sm font-medium ${res.completed ? "line-through text-slate-500" : "text-slate-900"}`}>
                    {res.title}
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {res.format} · {res.provider} · {res.skillTag} · {res.difficulty} ·{" "}
                    <span className="font-mono tabular-nums">{res.duration}</span>
                  </p>
                </div>
              </div>

              <a
                href={res.url}
                target="_blank"
                rel="noreferrer"
                className="px-3 py-1.5 text-xs font-medium border border-slate-200 text-slate-700 rounded-lg hover:bg-slate-50 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
              >
                Open
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
