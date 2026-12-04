import { useState } from "react";
import { CheckCircle2, Circle, FileText, FolderKanban, Github, Loader2, Sparkles } from "lucide-react";
import { useCareer } from "../context/CareerContext";
import { PROJECT_COVER_DATA_AI, PROJECT_COVER_FULLSTACK } from "../data/seedData";
import { PortfolioProject } from "../types/career";
import { postJson } from "../utils/api";

interface ProjectIdea {
  title: string;
  difficulty: string;
  summary: string;
  techStack: string[];
  measurableOutcome: string;
  milestones: string[];
}

export function BuildModule() {
  const { profile, projects, addProject, updateProject, toggleProjectMilestone } = useCareer();

  const [ideaLevel, setIdeaLevel] = useState("All");
  const [ideas, setIdeas] = useState<ProjectIdea[]>([]);
  const [loadingIdeas, setLoadingIdeas] = useState(false);
  const [activeFeedbackId, setActiveFeedbackId] = useState<string | null>(null);
  const [activeReadmeId, setActiveReadmeId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const generateIdeas = async () => {
    setLoadingIdeas(true);
    setError(null);
    try {
      const data = await postJson<{ ideas: ProjectIdea[] }>("/api/build/ideas", {
        profile,
        level: ideaLevel,
      });
      if (data.ideas?.length) {
        setIdeas(data.ideas);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to generate project ideas.");
    } finally {
      setLoadingIdeas(false);
    }
  };

  const adoptIdea = (idea: ProjectIdea) => {
    const newProj: PortfolioProject = {
      id: `proj-${Date.now()}`,
      title: idea.title,
      difficulty: idea.difficulty,
      summary: idea.summary,
      techStack: idea.techStack,
      measurableOutcome: idea.measurableOutcome,
      milestones: idea.milestones.map((text, idx) => ({
        id: `pm-${Date.now()}-${idx}`,
        text,
        done: false,
      })),
      githubUrl: `https://github.com/${profile.githubHandle || "student"}/${idea.title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .slice(0, 28)}`,
      liveUrl: "",
      coverImage: projects.length % 2 === 0 ? PROJECT_COVER_FULLSTACK : PROJECT_COVER_DATA_AI,
      showcased: true,
    };
    addProject(newProj);
    setIdeas((prev) => prev.filter((i) => i.title !== idea.title));
  };

  const requestFeedback = async (proj: PortfolioProject) => {
    setActiveFeedbackId(proj.id);
    setError(null);
    try {
      const feedback = await postJson<PortfolioProject["aiFeedback"]>("/api/build/feedback", {
        project: proj,
        mode: "feedback",
      });
      updateProject(proj.id, { aiFeedback: feedback });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to critique project.");
    } finally {
      setActiveFeedbackId(null);
    }
  };

  const generateReadme = async (proj: PortfolioProject) => {
    setActiveReadmeId(proj.id);
    setError(null);
    try {
      const data = await postJson<{ readme: string }>("/api/build/feedback", {
        project: proj,
        mode: "readme",
      });
      updateProject(proj.id, { readmeDraft: data.readme });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to generate README documentation.");
    } finally {
      setActiveReadmeId(null);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Build & Showcase — Project Studio</h1>
          <p className="text-sm text-slate-600 mt-1">
            Convert theoretical skills into portfolio-ready projects with milestone tracking, README synthesis, and AI critique.
          </p>
        </div>
        <div className="text-xs text-slate-500 font-mono tabular-nums">
          {projects.filter((p) => p.showcased).length} Showcased Projects · GitHub: @{profile.githubHandle}
        </div>
      </div>

      {/* AI Project Idea Generator */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">AI Project Idea Generator</h2>
            <p className="text-xs text-slate-500">
              Tailored to {profile.careerGoal} and your weak areas ({profile.weaknesses.join(", ")}).
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <select
              value={ideaLevel}
              onChange={(e) => setIdeaLevel(e.target.value)}
              className="px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
            >
              <option value="All">Beginner to Advanced</option>
              <option value="Beginner">Beginner</option>
              <option value="Intermediate">Intermediate</option>
              <option value="Advanced">Advanced</option>
            </select>
            <button
              type="button"
              disabled={loadingIdeas}
              onClick={generateIdeas}
              className="px-4 py-2 text-xs font-medium bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-60 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              {loadingIdeas ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
              Generate Project Ideas
            </button>
          </div>
        </div>

        {error && (
          <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-4 py-2.5">
            {error}
          </p>
        )}

        {ideas.length > 0 && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 pt-2">
            {ideas.map((idea) => (
              <div key={idea.title} className="border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4 bg-slate-50/50">
                <div className="space-y-2.5">
                  <p className="text-xs font-medium text-blue-600">{idea.difficulty}</p>
                  <h3 className="text-sm font-semibold text-slate-900">{idea.title}</h3>
                  <p className="text-xs text-slate-600 leading-relaxed">{idea.summary}</p>
                  <p className="text-xs text-slate-700">
                    <span className="font-medium">Stack:</span> {idea.techStack.join(" · ")}
                  </p>
                  <p className="text-xs text-emerald-700">
                    <span className="font-medium">Target Outcome:</span> {idea.measurableOutcome}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => adoptIdea(idea)}
                  className="w-full px-3 py-2 text-xs font-medium bg-slate-900 text-white rounded-lg hover:bg-slate-800"
                >
                  Start Building in Studio
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Active Portfolio Projects */}
      <section className="space-y-6">
        {projects.map((proj) => {
          const doneSteps = proj.milestones.filter((m) => m.done).length;
          return (
            <article key={proj.id} className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
                {/* Media Cover */}
                <div className="lg:col-span-4 bg-slate-100 border-b lg:border-b-0 lg:border-r border-slate-200 relative min-h-[220px]">
                  {proj.coverImage ? (
                    <img
                      src={proj.coverImage}
                      alt={proj.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center p-6 text-slate-400">
                      <FolderKanban className="w-8 h-8 mb-2" />
                      <span className="text-xs text-center">{proj.title}</span>
                    </div>
                  )}
                </div>

                {/* Project Workspace Details */}
                <div className="lg:col-span-8 p-6 space-y-5">
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2 text-xs text-slate-500">
                        <span>{proj.difficulty}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">
                          {doneSteps}/{proj.milestones.length} milestones
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{proj.showcased ? "In Public Portfolio" : "Draft"}</span>
                      </div>
                      <h3 className="text-lg font-semibold text-slate-900 mt-1">{proj.title}</h3>
                    </div>

                    <button
                      type="button"
                      onClick={() => updateProject(proj.id, { showcased: !proj.showcased })}
                      className={`px-3 py-1.5 text-xs font-medium rounded-lg border whitespace-nowrap shrink-0 ${
                        proj.showcased
                          ? "border-emerald-700 text-emerald-700 bg-emerald-50"
                          : "border-slate-200 text-slate-700"
                      }`}
                    >
                      {proj.showcased ? "Showcased on Profile" : "Add to Showcase"}
                    </button>
                  </div>

                  <p className="text-sm text-slate-600 leading-relaxed">{proj.summary}</p>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs bg-slate-50 border border-slate-200 rounded-lg p-3.5">
                    <div>
                      <span className="text-slate-500">Tech Stack: </span>
                      <span className="font-medium text-slate-900">{proj.techStack.join(" · ")}</span>
                    </div>
                    <div>
                      <span className="text-slate-500">Measurable Impact: </span>
                      <span className="font-medium text-slate-900">{proj.measurableOutcome}</span>
                    </div>
                  </div>

                  {/* Implementation Milestones */}
                  <div className="space-y-2">
                    <p className="text-xs font-medium text-slate-700">Implementation Milestones</p>
                    <div className="space-y-1.5">
                      {proj.milestones.map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => toggleProjectMilestone(proj.id, m.id)}
                          className="w-full text-left flex items-center gap-2.5 text-xs py-1 text-slate-700 hover:text-slate-900"
                        >
                          {m.done ? (
                            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                          ) : (
                            <Circle className="w-4 h-4 text-slate-400 shrink-0" />
                          )}
                          <span className={m.done ? "line-through text-slate-500" : ""}>{m.text}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* GitHub Link & AI Actions */}
                  <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-200">
                    <div className="flex items-center gap-2 text-xs text-slate-600 min-w-0">
                      <Github className="w-4 h-4 text-slate-500 shrink-0" />
                      <input
                        type="text"
                        value={proj.githubUrl}
                        onChange={(e) => updateProject(proj.id, { githubUrl: e.target.value })}
                        className="px-2.5 py-1 text-xs font-mono border border-slate-200 rounded-md w-64"
                        aria-label="GitHub repository URL"
                      />
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={activeReadmeId === proj.id}
                        onClick={() => generateReadme(proj)}
                        className="px-3 py-1.5 text-xs font-medium border border-slate-200 text-slate-700 rounded-lg hover:bg-slate-50 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
                      >
                        {activeReadmeId === proj.id ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <FileText className="w-3.5 h-3.5" />
                        )}
                        Generate README
                      </button>
                      <button
                        type="button"
                        disabled={activeFeedbackId === proj.id}
                        onClick={() => requestFeedback(proj)}
                        className="px-3 py-1.5 text-xs font-medium bg-blue-600 text-white rounded-lg hover:bg-blue-700 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
                      >
                        {activeFeedbackId === proj.id ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Sparkles className="w-3.5 h-3.5" />
                        )}
                        Get AI Critique
                      </button>
                    </div>
                  </div>

                  {/* AI Critique Output */}
                  {proj.aiFeedback && (
                    <div className="border-t border-slate-200 pt-4 space-y-2.5 text-xs">
                      <p className="font-semibold text-slate-900">AI Hiring Manager Review: {proj.aiFeedback.verdict}</p>
                      <p className="text-slate-600">
                        <span className="font-medium text-emerald-700">Strengths:</span>{" "}
                        {proj.aiFeedback.strengths.join(" · ")}
                      </p>
                      <p className="text-slate-600">
                        <span className="font-medium text-amber-700">Next Improvements:</span>{" "}
                        {proj.aiFeedback.improvements.join(" · ")}
                      </p>
                      <p className="bg-slate-50 border border-slate-200 rounded-lg p-3 text-slate-800">
                        <span className="font-medium">Suggested Resume Bullet:</span> {proj.aiFeedback.resumeBullet}
                      </p>
                    </div>
                  )}

                  {/* README Documentation Output */}
                  {proj.readmeDraft && (
                    <div className="border-t border-slate-200 pt-4 space-y-2">
                      <div className="flex items-center justify-between">
                        <p className="text-xs font-semibold text-slate-900">Generated README.md</p>
                        <button
                          type="button"
                          onClick={() => navigator.clipboard?.writeText(proj.readmeDraft || "")}
                          className="text-xs font-medium text-blue-600 hover:text-blue-700"
                        >
                          Copy Markdown
                        </button>
                      </div>
                      <pre className="text-xs font-mono bg-slate-900 text-slate-100 rounded-lg p-4 overflow-x-auto whitespace-pre-wrap max-h-64">
                        {proj.readmeDraft}
                      </pre>
                    </div>
                  )}
                </div>
              </div>
            </article>
          );
        })}
      </section>
    </div>
  );
}
