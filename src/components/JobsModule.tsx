import { useState } from "react";
import { Briefcase, Loader2, MessageSquare, Send, Sparkles } from "lucide-react";
import { useCareer } from "../context/CareerContext";
import { JobListing, JobMatchAnalysis, MockInterviewTurn } from "../types/career";
import { postJson } from "../utils/api";

export function JobsModule() {
  const { profile, jobs, updateJobStatus, addJobListing, branding, setActiveModule } = useCareer();

  const [tab, setTab] = useState<"jobs" | "matcher" | "interview">("jobs");
  const [selectedJobId, setSelectedJobId] = useState<string>(jobs[0]?.id ?? "");

  // Custom JD Matcher state
  const [jdTitle, setJdTitle] = useState(jobs[0]?.title ?? "");
  const [jdCompany, setJdCompany] = useState(jobs[0]?.company ?? "");
  const [jdText, setJdText] = useState(jobs[0]?.description ?? "");
  const [matchResult, setMatchResult] = useState<JobMatchAnalysis | null>(null);
  const [loadingMatch, setLoadingMatch] = useState(false);

  // Mock Interview Studio state
  const [interviewRole, setInterviewRole] = useState(profile.careerGoal);
  const [interviewType, setInterviewType] = useState<"Technical" | "HR" | "Behavioral">("Technical");
  const [turns, setTurns] = useState<MockInterviewTurn[]>([]);
  const [candidateAnswer, setCandidateAnswer] = useState("");
  const [loadingInterview, setLoadingInterview] = useState(false);

  const [error, setError] = useState<string | null>(null);

  const ownedSkillSet = new Set(profile.skills.map((s) => s.name.toLowerCase()));

  const computeQuickSkillMatch = (reqSkills: string[]) => {
    const matched = reqSkills.filter((r) =>
      Array.from(ownedSkillSet).some((o) => o.includes(r.toLowerCase()) || r.toLowerCase().includes(o))
    );
    const missing = reqSkills.filter((r) => !matched.includes(r));
    const pct = reqSkills.length ? Math.round((matched.length / reqSkills.length) * 100) : 100;
    return { matched, missing, pct };
  };

  const runJobMatchAnalysis = async (job?: JobListing) => {
    const title = job ? job.title : jdTitle;
    const company = job ? job.company : jdCompany;
    const description = job ? job.description : jdText;

    if (job) {
      setSelectedJobId(job.id);
      setJdTitle(job.title);
      setJdCompany(job.company);
      setJdText(job.description);
      setTab("matcher");
    }

    if (!description.trim()) return;
    setLoadingMatch(true);
    setError(null);
    try {
      const data = await postJson<JobMatchAnalysis>("/api/jobs/match", {
        profile,
        jobTitle: title,
        company,
        jobDescription: description,
        resumeText: `${branding.headline}\n${branding.resumeSummary}\n${branding.experienceBullets.join("\n")}`,
      });
      setMatchResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to analyze job match.");
    } finally {
      setLoadingMatch(false);
    }
  };

  const startMockInterview = async () => {
    setLoadingInterview(true);
    setError(null);
    try {
      const data = await postJson<{ nextQuestion: string }>("/api/jobs/interview", {
        profile,
        roleTitle: interviewRole,
        interviewType,
        history: [],
      });
      setTurns([{ role: "interviewer", content: data.nextQuestion }]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to start mock interview.");
    } finally {
      setLoadingInterview(false);
    }
  };

  const submitInterviewAnswer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!candidateAnswer.trim() || loadingInterview) return;
    const userMsg = candidateAnswer.trim();
    const updatedHistory = [...turns, { role: "candidate" as const, content: userMsg }];
    setTurns(updatedHistory);
    setCandidateAnswer("");
    setLoadingInterview(true);
    setError(null);

    try {
      const data = await postJson<{
        feedbackSummary: string;
        answerScore: number;
        strengths: string[];
        improvements: string[];
        nextQuestion: string;
      }>("/api/jobs/interview", {
        profile,
        roleTitle: interviewRole,
        interviewType,
        history: updatedHistory.map((t) => ({ role: t.role, content: t.content })),
        answer: userMsg,
      });

      setTurns((prev) => [
        ...prev,
        {
          role: "interviewer",
          content: data.nextQuestion,
          feedback: {
            feedbackSummary: data.feedbackSummary,
            answerScore: data.answerScore,
            strengths: data.strengths,
            improvements: data.improvements,
          },
        },
      ]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to evaluate interview response.");
    } finally {
      setLoadingInterview(false);
    }
  };

  const saveCustomJobToTracker = () => {
    if (!jdTitle.trim() || !jdCompany.trim()) return;
    addJobListing({
      id: `job-${Date.now()}`,
      title: jdTitle.trim(),
      company: jdCompany.trim(),
      location: "Custom Entry",
      type: "Internship",
      compensation: "Listed in JD",
      postedDate: "2026-12-03",
      requiredSkills: matchResult?.missingSkills ?? [],
      description: jdText,
      status: "Saved",
    });
    setTab("jobs");
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Internships & Jobs — Career Launchpad</h1>
          <p className="text-sm text-slate-600 mt-1">
            Discover matched roles, understand exact skill gaps behind every match score, track applications, and practice AI mock interviews.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start">
          <button
            type="button"
            onClick={() => setTab("jobs")}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              tab === "jobs" ? "bg-white text-slate-900 shadow-sm" : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Role Board & Tracker
          </button>
          <button
            type="button"
            onClick={() => setTab("matcher")}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              tab === "matcher" ? "bg-white text-slate-900 shadow-sm" : "text-slate-600 hover:text-slate-900"
            }`}
          >
            JD & Skill Gap Analyzer
          </button>
          <button
            type="button"
            onClick={() => setTab("interview")}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              tab === "interview" ? "bg-white text-slate-900 shadow-sm" : "text-slate-600 hover:text-slate-900"
            }`}
          >
            AI Mock Interview
          </button>
        </div>
      </div>

      {error && (
        <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-4 py-2.5">
          {error}
        </p>
      )}

      {/* TAB 1: Jobs Board & Application Pipeline */}
      {tab === "jobs" && (
        <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Recommended Internships & Entry-Level Roles</h2>
              <p className="text-xs text-slate-500">Live match percentage computed directly from your verified CareerOS skills.</p>
            </div>
          </div>

          <div className="divide-y divide-slate-200">
            {jobs.map((job) => {
              const { matched, missing, pct } = computeQuickSkillMatch(job.requiredSkills);
              return (
                <div key={job.id} className="p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
                  <div className="space-y-2 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <span className="font-semibold text-slate-800">{job.company}</span>
                      <span aria-hidden="true">·</span>
                      <span>{job.type}</span>
                      <span aria-hidden="true">·</span>
                      <span>{job.location}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums text-slate-700">{job.compensation}</span>
                    </div>
                    <h3 className="text-base font-semibold text-slate-900">{job.title}</h3>
                    <p className="text-sm text-slate-600 max-w-3xl">{job.description}</p>
                    <div className="flex flex-wrap items-center gap-4 text-xs pt-1">
                      <span className="font-mono tabular-nums font-semibold text-blue-600">
                        {pct}% Skill Match
                      </span>
                      <span className="text-emerald-700">
                        Matched: {matched.length ? matched.join(", ") : "Foundations"}
                      </span>
                      {missing.length > 0 && (
                        <span className="text-amber-700">Missing: {missing.join(", ")}</span>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                    <select
                      value={job.status}
                      onChange={(e) => updateJobStatus(job.id, e.target.value as JobListing["status"])}
                      aria-label={`Pipeline status for ${job.title}`}
                      className="px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-white text-slate-800"
                    >
                      <option value="Discovered">Discovered</option>
                      <option value="Saved">Saved</option>
                      <option value="Applied">Applied</option>
                      <option value="Interviewing">Interviewing</option>
                      <option value="Offer">Offer</option>
                    </select>

                    <button
                      type="button"
                      onClick={() => runJobMatchAnalysis(job)}
                      className="px-3 py-1.5 text-xs font-medium border border-slate-200 text-slate-700 rounded-lg hover:bg-slate-50 whitespace-nowrap"
                    >
                      Why I Match / Gaps
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setInterviewRole(`${job.title} at ${job.company}`);
                        setTurns([]);
                        setTab("interview");
                      }}
                      className="px-3 py-1.5 text-xs font-medium bg-blue-600 text-white rounded-lg hover:bg-blue-700 whitespace-nowrap"
                    >
                      Mock Interview
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* TAB 2: AI Job Description & Skill Gap Analyzer */}
      {tab === "matcher" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <h2 className="text-base font-semibold text-slate-900">Analyze Any Job Description</h2>
            <div className="grid grid-cols-2 gap-3">
              <label className="block space-y-1">
                <span className="text-xs font-medium text-slate-700">Role Title</span>
                <input
                  type="text"
                  value={jdTitle}
                  onChange={(e) => setJdTitle(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-medium text-slate-700">Company</span>
                <input
                  type="text"
                  value={jdCompany}
                  onChange={(e) => setJdCompany(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                />
              </label>
            </div>

            <label className="block space-y-1">
              <span className="text-xs font-medium text-slate-700">Paste Job Description</span>
              <textarea
                rows={7}
                value={jdText}
                onChange={(e) => setJdText(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
              />
            </label>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={loadingMatch}
                onClick={() => runJobMatchAnalysis()}
                className="flex-1 px-4 py-2 text-xs font-medium bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-60 inline-flex items-center justify-center gap-1.5"
              >
                {loadingMatch ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                Evaluate Resume-to-JD Match
              </button>
              <button
                type="button"
                onClick={saveCustomJobToTracker}
                className="px-3 py-2 text-xs font-medium border border-slate-200 text-slate-700 rounded-lg hover:bg-slate-50 whitespace-nowrap"
              >
                Save to Tracker
              </button>
            </div>
          </div>

          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
            {matchResult ? (
              <>
                <div className="flex items-center justify-between border-b border-slate-200 pb-4">
                  <div>
                    <p className="text-xs text-slate-500">Match Diagnostic for {jdTitle} · {jdCompany}</p>
                    <h3 className="text-lg font-semibold text-slate-900 mt-0.5">{matchResult.verdictLabel}</h3>
                  </div>
                  <p className="text-3xl font-semibold font-mono tabular-nums text-blue-600">
                    {matchResult.matchScore}%
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                  <div className="border border-slate-200 rounded-lg p-4 space-y-2">
                    <h4 className="font-semibold text-emerald-800">Why You Match</h4>
                    <ul className="list-disc pl-4 space-y-1 text-slate-700">
                      {matchResult.whyMatches.map((item, idx) => (
                        <li key={idx}>{item}</li>
                      ))}
                    </ul>
                  </div>
                  <div className="border border-slate-200 rounded-lg p-4 space-y-2">
                    <h4 className="font-semibold text-amber-800">Where You Fall Short</h4>
                    <ul className="list-disc pl-4 space-y-1 text-slate-700">
                      {matchResult.whyNotMatch.map((item, idx) => (
                        <li key={idx}>{item}</li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="border border-slate-200 rounded-lg p-4 space-y-2 text-xs bg-slate-50">
                  <h4 className="font-semibold text-slate-900">Missing Skills & ATS Keywords</h4>
                  <p className="text-slate-700">{matchResult.missingSkills.join(" · ")}</p>
                </div>

                <div className="space-y-2 text-xs">
                  <h4 className="font-semibold text-slate-900">Recommended Action Plan Before Applying</h4>
                  <ul className="list-disc pl-4 space-y-1 text-slate-700">
                    {matchResult.actionPlan.map((step, idx) => (
                      <li key={idx}>{step}</li>
                    ))}
                  </ul>
                  <div className="pt-2 flex gap-2">
                    <button
                      type="button"
                      onClick={() => setActiveModule("learn")}
                      className="px-3 py-1.5 text-xs font-medium bg-slate-900 text-white rounded-lg hover:bg-slate-800"
                    >
                      Close Gaps in Learn Hub
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveModule("identity")}
                      className="px-3 py-1.5 text-xs font-medium border border-slate-200 text-slate-700 rounded-lg hover:bg-slate-50"
                    >
                      Tailor Resume
                    </button>
                  </div>
                </div>
              </>
            ) : (
              <div className="p-10 text-center text-sm text-slate-500">
                Select a role from the board or paste a job description to see exactly why you match, what skills are missing, and what to improve first.
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: AI Mock Interview Simulator */}
      {tab === "interview" && (
        <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">AI Mock Interview Studio</h2>
              <p className="text-xs text-slate-500">
                Practice Technical, HR, and STAR Behavioral loops with instant structured rubric feedback.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="text"
                value={interviewRole}
                onChange={(e) => setInterviewRole(e.target.value)}
                className="px-3 py-1.5 text-sm border border-slate-200 rounded-lg bg-white w-52"
                aria-label="Target interview role"
              />
              <select
                value={interviewType}
                onChange={(e) => setInterviewType(e.target.value as "Technical" | "HR" | "Behavioral")}
                className="px-3 py-1.5 text-sm border border-slate-200 rounded-lg bg-white"
              >
                <option value="Technical">Technical</option>
                <option value="Behavioral">Behavioral (STAR)</option>
                <option value="HR">HR & Culture</option>
              </select>
              <button
                type="button"
                disabled={loadingInterview}
                onClick={startMockInterview}
                className="px-4 py-1.5 text-xs font-medium bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-60 inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                {loadingInterview ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <MessageSquare className="w-3.5 h-3.5" />}
                {turns.length ? "Restart Session" : "Start Interview"}
              </button>
            </div>
          </div>

          <div className="p-6 space-y-5">
            {turns.length === 0 ? (
              <div className="p-10 text-center border border-dashed border-slate-200 rounded-lg space-y-2">
                <Briefcase className="w-6 h-6 text-slate-400 mx-auto" />
                <p className="text-sm text-slate-600">
                  Choose Technical, Behavioral, or HR mode above and click &ldquo;Start Interview&rdquo; to begin your live loop.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {turns.map((turn, idx) => (
                  <div key={idx} className="space-y-3">
                    {turn.feedback && (
                      <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 space-y-1.5 text-xs">
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-slate-900">Answer Evaluation</span>
                          <span className="font-mono tabular-nums font-semibold text-blue-600">
                            {turn.feedback.answerScore}/10
                          </span>
                        </div>
                        <p className="text-slate-700">{turn.feedback.feedbackSummary}</p>
                        <p className="text-emerald-700">
                          Strengths: {turn.feedback.strengths.join(" · ")}
                        </p>
                        <p className="text-amber-700">
                          Improve: {turn.feedback.improvements.join(" · ")}
                        </p>
                      </div>
                    )}

                    <div
                      className={`p-4 rounded-xl border text-sm ${
                        turn.role === "interviewer"
                          ? "bg-white border-slate-200 text-slate-900"
                          : "bg-blue-50 border-blue-200 text-slate-900 ml-8"
                      }`}
                    >
                      <p className="text-xs font-medium text-slate-500 mb-1">
                        {turn.role === "interviewer" ? `${interviewType} Interviewer` : `${profile.name} (You)`}
                      </p>
                      <p className="leading-relaxed whitespace-pre-wrap">{turn.content}</p>
                    </div>
                  </div>
                ))}

                <form onSubmit={submitInterviewAnswer} className="flex gap-2 pt-2">
                  <textarea
                    rows={3}
                    placeholder="Type your interview answer here (use STAR structure or explain technical trade-offs)..."
                    value={candidateAnswer}
                    onChange={(e) => setCandidateAnswer(e.target.value)}
                    className="flex-1 px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                  <button
                    type="submit"
                    disabled={loadingInterview || !candidateAnswer.trim()}
                    className="px-4 py-2 text-xs font-medium bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-60 inline-flex items-center gap-1.5 self-end whitespace-nowrap"
                  >
                    {loadingInterview ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                    Submit Answer
                  </button>
                </form>
              </div>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
