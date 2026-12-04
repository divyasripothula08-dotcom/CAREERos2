import { useState } from "react";
import { ArrowRight, Check, Loader2, Plus, Send, Sparkles, X } from "lucide-react";
import { useCareer } from "../context/CareerContext";
import { AgentMessage, AgentSuggestedAction } from "../types/career";
import { postJson } from "../utils/api";

const QUICK_PROMPTS = [
  "I want to become a software developer, where do I start?",
  "What is my highest-leverage next step this week?",
  "Which skill gap is blocking my internship applications?",
  "Suggest a weekend portfolio project to boost my resume.",
];

export function AgentWorkspace({
  isDrawer = false,
  onClose,
}: {
  isDrawer?: boolean;
  onClose?: () => void;
}) {
  const {
    profile,
    roadmap,
    projects,
    opportunities,
    jobs,
    metrics,
    agentMessages,
    setAgentMessages,
    setActiveModule,
    addCustomMilestone,
  } = useCareer();

  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [appliedActionIds, setAppliedActionIds] = useState<Record<string, boolean>>({});
  const [error, setError] = useState<string | null>(null);

  const buildSnapshot = () => ({
    profile: {
      name: profile.name,
      academicYear: profile.academicYear,
      degree: profile.degree,
      careerGoal: profile.careerGoal,
      interests: profile.interests,
      weaknesses: profile.weaknesses,
      weeklyStudyHours: profile.weeklyStudyHours,
      streakDays: profile.streakDays,
      skills: profile.skills,
    },
    roadmapSummary: {
      roleTitle: roadmap.roleTitle,
      completionPercent: metrics.roadmapPercent,
      nextMilestone: metrics.nextMilestoneTitle,
      phases: roadmap.phases.map((p) => ({
        name: p.name,
        done: p.milestones.filter((m) => m.completed).length,
        total: p.milestones.length,
      })),
    },
    projects: projects.map((p) => ({ title: p.title, stack: p.techStack, showcased: p.showcased })),
    savedOpportunities: opportunities.filter((o) => o.bookmarked).map((o) => ({ title: o.title, deadline: o.deadline })),
    trackedJobs: jobs.map((j) => ({ title: j.title, company: j.company, status: j.status })),
    brandingScore: metrics.brandingScore,
  });

  const sendMessage = async (textToSend?: string) => {
    const text = (textToSend ?? input).trim();
    if (!text || loading) return;

    const userMsg: AgentMessage = {
      id: `user-${Date.now()}`,
      role: "user",
      content: text,
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };

    setAgentMessages((prev) => [...prev, userMsg]);
    if (!textToSend) setInput("");
    setLoading(true);
    setError(null);

    try {
      const data = await postJson<{
        reply: string;
        diagnosis: string;
        nextBestAction: string;
        suggestedActions: AgentSuggestedAction[];
      }>("/api/agent", {
        message: text,
        history: agentMessages.map((m) => ({ role: m.role, content: m.content })),
        workspaceSnapshot: buildSnapshot(),
      });

      const assistantMsg: AgentMessage = {
        id: `agent-${Date.now()}`,
        role: "assistant",
        content: data.reply,
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        diagnosis: data.diagnosis,
        nextBestAction: data.nextBestAction,
        suggestedActions: data.suggestedActions,
      };
      setAgentMessages((prev) => [...prev, assistantMsg]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to reach AI Career Agent.");
    } finally {
      setLoading(false);
    }
  };

  const executeAction = (msgId: string, idx: number, action: AgentSuggestedAction) => {
    const key = `${msgId}-${idx}`;
    if (action.actionType === "add_milestone" && action.milestoneTitle) {
      addCustomMilestone(
        roadmap.phases[0]?.id ?? "phase-1",
        action.milestoneTitle,
        action.milestoneSkill || "Core Skill"
      );
      setAppliedActionIds((prev) => ({ ...prev, [key]: true }));
      return;
    }
    setActiveModule(action.targetModule || "roadmap");
    if (isDrawer && onClose) onClose();
  };

  return (
    <div className={`flex flex-col ${isDrawer ? "h-full" : "min-h-[calc(100vh-8rem)] bg-white border border-slate-200 rounded-xl overflow-hidden"}`}>
      {/* Header */}
      <div className="px-6 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-blue-600" />
            <h2 className="text-base font-semibold text-slate-900">AI Career Agent</h2>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Synced with {profile.name} · {profile.careerGoal} · {metrics.roadmapPercent}% Roadmap · {metrics.brandingScore}/100 Brand
          </p>
        </div>
        {isDrawer && onClose && (
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-200/60"
            aria-label="Close AI Agent drawer"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Live Context Strip */}
      <div className="px-6 py-2.5 border-b border-slate-200 bg-white flex flex-wrap items-center gap-3 text-xs text-slate-500">
        <span>Active Context:</span>
        <span className="font-medium text-slate-800">{profile.academicYear}</span>
        <span aria-hidden="true">·</span>
        <span className="font-mono tabular-nums">{profile.skills.length} skills</span>
        <span aria-hidden="true">·</span>
        <span className="font-mono tabular-nums">{projects.length} projects</span>
        <span aria-hidden="true">·</span>
        <span className="font-mono tabular-nums">{jobs.length} tracked jobs</span>
      </div>

      {/* Conversation Feed */}
      <div className="flex-1 overflow-y-auto p-6 space-y-5 bg-slate-50/40">
        {agentMessages.map((msg) => (
          <div
            key={msg.id}
            className={`max-w-3xl ${msg.role === "user" ? "ml-auto" : ""}`}
          >
            <div
              className={`rounded-xl p-4 border ${
                msg.role === "user"
                  ? "bg-slate-900 text-white border-slate-900"
                  : "bg-white text-slate-900 border-slate-200"
              }`}
            >
              <div className="flex items-center justify-between text-xs mb-1.5 opacity-75">
                <span className="font-medium">
                  {msg.role === "user" ? profile.name : "CareerOS Agent"}
                </span>
                <span className="font-mono tabular-nums">{msg.timestamp}</span>
              </div>

              <p className="text-sm leading-relaxed whitespace-pre-wrap">{msg.content}</p>

              {msg.diagnosis && (
                <div className="mt-3 pt-3 border-t border-slate-200 space-y-1.5 text-xs">
                  <p className="text-slate-600">
                    <span className="font-semibold text-slate-900">Diagnosis:</span> {msg.diagnosis}
                  </p>
                  {msg.nextBestAction && (
                    <p className="text-blue-700">
                      <span className="font-semibold">Next Best Action:</span> {msg.nextBestAction}
                    </p>
                  )}
                </div>
              )}

              {msg.suggestedActions && msg.suggestedActions.length > 0 && (
                <div className="mt-3 pt-3 border-t border-slate-200 flex flex-wrap gap-2">
                  {msg.suggestedActions.map((act, idx) => {
                    const done = appliedActionIds[`${msg.id}-${idx}`];
                    return (
                      <button
                        key={`${act.label}-${idx}`}
                        type="button"
                        onClick={() => executeAction(msg.id, idx, act)}
                        className="px-3 py-1.5 text-xs font-medium bg-slate-100 hover:bg-blue-50 hover:text-blue-700 text-slate-800 rounded-lg inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                      >
                        {act.actionType === "add_milestone" ? (
                          done ? (
                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                          ) : (
                            <Plus className="w-3.5 h-3.5" />
                          )
                        ) : (
                          <ArrowRight className="w-3.5 h-3.5" />
                        )}
                        {done ? "Added to Roadmap" : act.label}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        ))}

        {loading && (
          <div className="max-w-md bg-white border border-slate-200 rounded-xl p-4 flex items-center gap-2.5 text-xs text-slate-600">
            <Loader2 className="w-4 h-4 animate-spin text-blue-600" />
            Synthesizing advice across your 7 CareerOS modules...
          </div>
        )}

        {error && (
          <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-4 py-2.5">
            {error}
          </p>
        )}
      </div>

      {/* Quick Prompts & Input */}
      <div className="p-4 border-t border-slate-200 bg-white space-y-3">
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {QUICK_PROMPTS.map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => sendMessage(q)}
              className="px-3 py-1.5 text-xs border border-slate-200 text-slate-700 rounded-lg hover:bg-slate-50 whitespace-nowrap shrink-0"
            >
              {q}
            </button>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage();
          }}
          className="flex gap-2"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask anything about your career path, skill gaps, projects, resume, or interviews..."
            className="flex-1 px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="px-4 py-2.5 text-xs font-medium bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-60 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <Send className="w-3.5 h-3.5" />
            Send
          </button>
        </form>
      </div>
    </div>
  );
}
