import { useState } from "react";
import { ArrowRight, CheckCircle2, Circle, Loader2, Plus, RefreshCw, Sparkles } from "lucide-react";
import { useCareer } from "../context/CareerContext";
import { CareerRoadmap } from "../types/career";
import { postJson } from "../utils/api";

export function RoadmapModule() {
  const {
    profile,
    roadmap,
    setRoadmap,
    toggleMilestone,
    addCustomMilestone,
    metrics,
    setActiveModule,
    updateProfile,
  } = useCareer();

  const [roleInput, setRoleInput] = useState(roadmap.roleTitle);
  const [loadingMode, setLoadingMode] = useState<"generate" | "adapt" | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [showAddForm, setShowAddForm] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newSkill, setNewSkill] = useState("");
  const [newDue, setNewDue] = useState("2027-01-20");
  const [targetPhaseId, setTargetPhaseId] = useState(roadmap.phases[0]?.id ?? "phase-1");

  const completedTitles = new Set(
    roadmap.phases.flatMap((p) => p.milestones).filter((m) => m.completed).map((m) => m.title)
  );

  const runRoadmapAI = async (mode: "generate" | "adapt") => {
    const cleanRole = roleInput.trim() || profile.careerGoal;
    setLoadingMode(mode);
    setError(null);
    if (mode === "generate") {
      updateProfile({ careerGoal: cleanRole });
    }
    try {
      const generated = await postJson<{
        roleTitle: string;
        overview: string;
        phases: Array<{
          id: string;
          name: string;
          timeframe: string;
          description: string;
          milestones: Array<{
            id: string;
            title: string;
            category: string;
            skillTag: string;
            dependencies: string[];
            estimatedHours: number;
            dueDate: string;
            deliverable: string;
          }>;
        }>;
      }>("/api/roadmap", {
        profile,
        targetRole: cleanRole,
        mode,
        currentRoadmap: mode === "adapt" ? roadmap : undefined,
      });

      if (generated.phases?.length) {
        const previousDone = new Set(completedTitles);
        const hydrated: CareerRoadmap = {
          roleTitle: generated.roleTitle || cleanRole,
          overview: generated.overview,
          phases: generated.phases.map((p) => ({
            ...p,
            milestones: p.milestones.map((m) => ({
              ...m,
              completed: mode === "adapt" && previousDone.has(m.title),
            })),
          })),
        };
        setRoadmap(hydrated);
        setTargetPhaseId(hydrated.phases[0]?.id ?? "");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to generate roadmap.");
    } finally {
      setLoadingMode(null);
    }
  };

  const handleAddMilestone = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    addCustomMilestone(targetPhaseId, newTitle.trim(), newSkill.trim() || "General", newDue);
    setNewTitle("");
    setNewSkill("");
    setShowAddForm(false);
  };

  const getDeadlineLabel = (dueDate: string, completed: boolean) => {
    if (completed) return { text: "Completed", tone: "text-emerald-700" };
    const due = new Date(dueDate).getTime();
    const now = new Date("2026-12-03").getTime();
    const diffDays = Math.round((due - now) / (1000 * 60 * 60 * 24));
    if (diffDays < 0) return { text: `Overdue (${dueDate})`, tone: "text-red-700 font-medium" };
    if (diffDays <= 14) return { text: `Due in ${diffDays}d (${dueDate})`, tone: "text-amber-700 font-medium" };
    return { text: `Due ${dueDate}`, tone: "text-slate-500" };
  };

  return (
    <div className="space-y-8">
      {/* Header & Generator Controls */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <span>Target Career Path</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">{metrics.completedMilestones}/{metrics.totalMilestones} Milestones Done</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">{profile.weeklyStudyHours} hrs/week pace</span>
            </div>
            <h1 className="text-2xl font-semibold text-slate-900">{roadmap.roleTitle} Roadmap</h1>
            <p className="text-sm text-slate-600 max-w-3xl">{roadmap.overview}</p>
          </div>

          <div className="text-left lg:text-right shrink-0">
            <p className="text-3xl font-semibold font-mono tabular-nums text-blue-600">{metrics.roadmapPercent}%</p>
            <p className="text-xs text-slate-500">Overall Completion</p>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
          <div
            className="h-full bg-blue-600 rounded-full transition-all"
            style={{ width: `${metrics.roadmapPercent}%` }}
          />
        </div>

        {/* Dynamic Goal & Adaptive Controls */}
        <div className="flex flex-col md:flex-row items-stretch md:items-center gap-3 pt-2 border-t border-slate-200">
          <input
            type="text"
            value={roleInput}
            onChange={(e) => setRoleInput(e.target.value)}
            placeholder="Enter any target career role (e.g. Full Stack Developer, ML Engineer)"
            className="flex-1 px-3.5 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={loadingMode !== null}
              onClick={() => runRoadmapAI("generate")}
              className="px-4 py-2 text-xs font-medium bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-60 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              {loadingMode === "generate" ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
              Generate AI Roadmap
            </button>
            <button
              type="button"
              disabled={loadingMode !== null}
              onClick={() => runRoadmapAI("adapt")}
              className="px-4 py-2 text-xs font-medium bg-slate-100 text-slate-900 rounded-lg hover:bg-slate-200 disabled:opacity-60 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              {loadingMode === "adapt" ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
              Adapt to My Progress
            </button>
            <button
              type="button"
              onClick={() => setShowAddForm((v) => !v)}
              className="px-3 py-2 text-xs font-medium border border-slate-200 text-slate-700 rounded-lg hover:bg-slate-50 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Goal
            </button>
          </div>
        </div>

        {showAddForm && (
          <form onSubmit={handleAddMilestone} className="grid grid-cols-1 md:grid-cols-12 gap-3 pt-3 border-t border-slate-200">
            <input
              type="text"
              required
              placeholder="Custom milestone title"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              className="md:col-span-4 px-3 py-2 text-sm border border-slate-200 rounded-lg"
            />
            <input
              type="text"
              placeholder="Skill tag (e.g. Docker)"
              value={newSkill}
              onChange={(e) => setNewSkill(e.target.value)}
              className="md:col-span-3 px-3 py-2 text-sm border border-slate-200 rounded-lg"
            />
            <select
              value={targetPhaseId}
              onChange={(e) => setTargetPhaseId(e.target.value)}
              className="md:col-span-2 px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
            >
              {roadmap.phases.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
            <input
              type="date"
              value={newDue}
              onChange={(e) => setNewDue(e.target.value)}
              className="md:col-span-2 px-3 py-2 text-sm font-mono border border-slate-200 rounded-lg"
            />
            <button
              type="submit"
              className="md:col-span-1 px-3 py-2 text-xs font-medium bg-slate-900 text-white rounded-lg hover:bg-slate-800"
            >
              Save
            </button>
          </form>
        )}

        {error && (
          <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-4 py-2.5">
            {error}
          </p>
        )}
      </div>

      {/* Interactive Timeline & Phase Milestone Cards */}
      <div className="space-y-6">
        {roadmap.phases.map((phase) => {
          const doneCount = phase.milestones.filter((m) => m.completed).length;
          return (
            <section key={phase.id} className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <span className="font-mono tabular-nums">{phase.timeframe}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">
                      {doneCount}/{phase.milestones.length} completed
                    </span>
                  </div>
                  <h2 className="text-base font-semibold text-slate-900 mt-0.5">{phase.name}</h2>
                  <p className="text-xs text-slate-600 mt-0.5">{phase.description}</p>
                </div>
              </div>

              <div className="divide-y divide-slate-200">
                {phase.milestones.map((m) => {
                  const deadline = getDeadlineLabel(m.dueDate, m.completed);
                  const unmetDeps = m.dependencies.filter((d) => !completedTitles.has(d));
                  return (
                    <div
                      key={m.id}
                      className="px-6 py-4 flex flex-col md:flex-row md:items-start justify-between gap-4 hover:bg-slate-50/70 transition-colors"
                    >
                      <div className="flex items-start gap-3.5 min-w-0">
                        <button
                          type="button"
                          onClick={() => toggleMilestone(m.id)}
                          className="mt-0.5 text-slate-400 hover:text-blue-600 transition-colors shrink-0"
                          aria-label={`Toggle milestone ${m.title}`}
                        >
                          {m.completed ? (
                            <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                          ) : (
                            <Circle className="w-5 h-5" />
                          )}
                        </button>

                        <div className="space-y-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                            <span>{m.category}</span>
                            <span aria-hidden="true">·</span>
                            <span className="font-medium text-slate-700">{m.skillTag}</span>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono tabular-nums">{m.estimatedHours}h est.</span>
                          </div>
                          <p
                            className={`text-sm font-semibold ${
                              m.completed ? "text-slate-500 line-through" : "text-slate-900"
                            }`}
                          >
                            {m.title}
                          </p>
                          <p className="text-xs text-slate-600">
                            Deliverable: {m.deliverable}
                          </p>
                          {m.dependencies.length > 0 && (
                            <p className="text-xs text-slate-500">
                              Depends on:{" "}
                              <span className={unmetDeps.length > 0 ? "text-amber-700" : "text-emerald-700"}>
                                {m.dependencies.join(", ")}
                                {unmetDeps.length > 0 ? " (Pending)" : " (Ready)"}
                              </span>
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center md:flex-col md:items-end justify-between gap-2 shrink-0 pl-8 md:pl-0">
                        <span className={`text-xs font-mono tabular-nums ${deadline.tone}`}>
                          {deadline.text}
                        </span>
                        {!m.completed && (
                          <button
                            type="button"
                            onClick={() => setActiveModule("learn")}
                            className="text-xs font-medium text-blue-600 hover:text-blue-700 inline-flex items-center gap-1 whitespace-nowrap"
                          >
                            Study skill
                            <ArrowRight className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
