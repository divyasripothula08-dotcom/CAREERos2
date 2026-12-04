import { useState } from "react";
import { Check, Compass, Loader2, ArrowRight } from "lucide-react";
import { useCareer } from "../context/CareerContext";
import { CareerRecommendation, CareerRoadmap } from "../types/career";
import { postJson } from "../utils/api";

const INDUSTRY_TRENDS = [
  {
    sector: "Applied AI Engineering",
    growth: "+34% YoY Roles",
    coreStack: "TypeScript, Python, Retrieval Pipelines, Evals",
    outlook: "High entry-level hiring for builders who connect LLMs to real web products.",
  },
  {
    sector: "Full Stack Cloud SaaS",
    growth: "+21% YoY Roles",
    coreStack: "React, Node.js, PostgreSQL, Automated Testing",
    outlook: "Consistent internship demand across startups and mid-market engineering teams.",
  },
  {
    sector: "Data & Analytics Engineering",
    growth: "+26% YoY Roles",
    coreStack: "SQL, Python, dbt, Warehouse Modeling",
    outlook: "Strong bridge role for CS, math, and economics undergraduates.",
  },
  {
    sector: "Product Management & Growth",
    growth: "+18% YoY Roles",
    coreStack: "User Research, SQL Funnels, Roadmapping, API Literacy",
    outlook: "Associate PM programs prioritize students with shipped hackathon/campus products.",
  },
];

export function DiscoverModule() {
  const {
    profile,
    updateProfile,
    recommendations,
    setRecommendations,
    discoverySummary,
    setDiscoverySummary,
    setRoadmap,
    setActiveModule,
  } = useCareer();

  const [workStyle, setWorkStyle] = useState("Building end-to-end digital products");
  const [aptitudeStrength, setAptitudeStrength] = useState("Logical problem-solving & systems debugging");
  const [careerPriority, setCareerPriority] = useState("Fast internship readiness & strong engineering mentorship");
  const [backgroundNote, setBackgroundNote] = useState(
    `${profile.academicYear} ${profile.degree} student interested in ${profile.interests.join(", ")}`
  );
  const [selectedCompareIds, setSelectedCompareIds] = useState<string[]>(
    recommendations.slice(0, 3).map((r) => r.id)
  );
  const [loading, setLoading] = useState(false);
  const [adoptingRole, setAdoptingRole] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const runAssessment = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const data = await postJson<{ summary: string; recommendations: CareerRecommendation[] }>(
        "/api/discover",
        {
          profile,
          assessment: {
            workStyle,
            aptitudeStrength,
            careerPriority,
            backgroundNote,
          },
        }
      );
      if (data.recommendations?.length) {
        setRecommendations(data.recommendations);
        setDiscoverySummary(data.summary);
        setSelectedCompareIds(data.recommendations.slice(0, 3).map((r) => r.id));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to run discovery assessment.");
    } finally {
      setLoading(false);
    }
  };

  const handleAdoptCareer = async (rec: CareerRecommendation) => {
    setAdoptingRole(rec.id);
    setError(null);
    updateProfile({ careerGoal: rec.title });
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
        profile: { ...profile, careerGoal: rec.title },
        targetRole: rec.title,
        mode: "generate",
      });

      if (generated.phases?.length) {
        const hydrated: CareerRoadmap = {
          roleTitle: generated.roleTitle || rec.title,
          overview: generated.overview,
          phases: generated.phases.map((p) => ({
            ...p,
            milestones: p.milestones.map((m) => ({ ...m, completed: false })),
          })),
        };
        setRoadmap(hydrated);
      }
      setActiveModule("roadmap");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Adopted career goal, but failed to generate AI roadmap.");
    } finally {
      setAdoptingRole(null);
    }
  };

  const toggleCompare = (id: string) => {
    setSelectedCompareIds((prev) =>
      prev.includes(id)
        ? prev.filter((item) => item !== id)
        : prev.length >= 3
        ? [...prev.slice(1), id]
        : [...prev, id]
    );
  };

  const ownedSkillNames = new Set(profile.skills.map((s) => s.name.toLowerCase()));
  const comparedPaths = recommendations.filter((r) => selectedCompareIds.includes(r.id));

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Career Discovery Engine</h1>
          <p className="text-sm text-slate-600 mt-1">
            Assess your aptitudes, skills, and interests to uncover your top 5 personalized career trajectories.
          </p>
        </div>
        <div className="text-xs text-slate-500">
          Active Goal: <span className="font-semibold text-slate-900">{profile.careerGoal}</span>
        </div>
      </div>

      {/* Interactive Assessment Form */}
      <form onSubmit={runAssessment} className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">AI Interest & Aptitude Assessment</h2>
            <p className="text-xs text-slate-500">
              Combines your responses with your live skill inventory ({profile.skills.length} skills).
            </p>
          </div>
          <button
            type="submit"
            disabled={loading}
            className="px-4 py-2 text-sm font-medium bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-60 inline-flex items-center gap-2 whitespace-nowrap shrink-0"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Compass className="w-4 h-4" />}
            {loading ? "Analyzing Profile..." : "Recommend Top 5 Paths"}
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-slate-700">Preferred Work Focus</span>
            <select
              value={workStyle}
              onChange={(e) => setWorkStyle(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              <option>Building end-to-end digital products</option>
              <option>Analyzing data, models, and intelligent algorithms</option>
              <option>Designing human-centered interfaces & visual flows</option>
              <option>Architecting backend APIs, cloud, and reliability</option>
              <option>Defining product strategy, growth, and business metrics</option>
            </select>
          </label>

          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-slate-700">Core Aptitude Strength</span>
            <select
              value={aptitudeStrength}
              onChange={(e) => setAptitudeStrength(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              <option>Logical problem-solving & systems debugging</option>
              <option>Mathematical modeling & statistical reasoning</option>
              <option>Creative synthesis & visual communication</option>
              <option>Structured leadership & cross-team coordination</option>
            </select>
          </label>

          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-slate-700">Primary Career Priority</span>
            <select
              value={careerPriority}
              onChange={(e) => setCareerPriority(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              <option>Fast internship readiness & strong engineering mentorship</option>
              <option>High long-term compensation ceiling</option>
              <option>Frontier AI & research impact</option>
              <option>Non-coding or hybrid business-tech transition</option>
            </select>
          </label>
        </div>

        <label className="block space-y-1.5">
          <span className="text-xs font-medium text-slate-700">Background & Exploration Context</span>
          <input
            type="text"
            value={backgroundNote}
            onChange={(e) => setBackgroundNote(e.target.value)}
            className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
        </label>

        {error && (
          <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-4 py-2.5">
            {error}
          </p>
        )}
      </form>

      {/* Top 5 Personalized Recommendations */}
      <section className="space-y-4">
        <div className="bg-slate-100 border border-slate-200 rounded-xl px-5 py-4">
          <p className="text-xs font-medium text-slate-500">Discovery Synthesis</p>
          <p className="text-sm text-slate-800 mt-1">{discoverySummary}</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {recommendations.map((rec, idx) => {
            const isGoal = profile.careerGoal.toLowerCase() === rec.title.toLowerCase();
            const isCompared = selectedCompareIds.includes(rec.id);
            return (
              <div
                key={rec.id}
                className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between gap-5"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-2 text-xs text-slate-500">
                        <span className="font-mono tabular-nums">0{idx + 1}</span>
                        <span aria-hidden="true">·</span>
                        <span>{rec.industry}</span>
                        <span aria-hidden="true">·</span>
                        <span>{rec.difficulty}</span>
                      </div>
                      <h3 className="text-lg font-semibold text-slate-900 mt-1">{rec.title}</h3>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-lg font-semibold font-mono tabular-nums text-blue-600">
                        {rec.matchScore}%
                      </p>
                      <p className="text-xs text-slate-500">Profile Fit</p>
                    </div>
                  </div>

                  <p className="text-sm text-slate-600 leading-relaxed">{rec.fitRationale}</p>

                  <div className="grid grid-cols-3 gap-3 py-3 border-y border-slate-200 text-xs">
                    <div>
                      <p className="text-slate-500">Entry Salary</p>
                      <p className="font-mono tabular-nums font-medium text-slate-900 mt-0.5">{rec.entrySalary}</p>
                    </div>
                    <div>
                      <p className="text-slate-500">3–5 Yr Salary</p>
                      <p className="font-mono tabular-nums font-medium text-slate-900 mt-0.5">{rec.midSalary}</p>
                    </div>
                    <div>
                      <p className="text-slate-500">Ramp Time</p>
                      <p className="font-mono tabular-nums font-medium text-slate-900 mt-0.5">{rec.estimatedMonths} months</p>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <p className="text-xs font-medium text-slate-700">Required Skills (Green = Ready, Slate = Learn)</p>
                    <p className="text-xs leading-relaxed">
                      {rec.requiredSkills.map((skill, sIdx) => {
                        const hasSkill = Array.from(ownedSkillNames).some(
                          (owned) => owned.includes(skill.toLowerCase()) || skill.toLowerCase().includes(owned)
                        );
                        return (
                          <span key={skill}>
                            <span className={hasSkill ? "text-emerald-700 font-medium" : "text-slate-600"}>
                              {hasSkill ? `✓ ${skill}` : skill}
                            </span>
                            {sIdx < rec.requiredSkills.length - 1 && (
                              <span className="text-slate-300 mx-1.5" aria-hidden="true">·</span>
                            )}
                          </span>
                        );
                      })}
                    </p>
                  </div>

                  <p className="text-xs text-slate-500 leading-relaxed">
                    <span className="font-medium text-slate-700">Future Scope:</span> {rec.futureScope}
                  </p>
                </div>

                <div className="flex items-center justify-between gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => toggleCompare(rec.id)}
                    className={`px-3 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                      isCompared
                        ? "border-slate-900 bg-slate-900 text-white"
                        : "border-slate-200 text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    {isCompared ? "In Comparison" : "Compare Path"}
                  </button>

                  <button
                    type="button"
                    disabled={adoptingRole === rec.id}
                    onClick={() => handleAdoptCareer(rec)}
                    className={`px-4 py-2 text-xs font-medium rounded-lg inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                      isGoal
                        ? "bg-emerald-700 text-white hover:bg-emerald-800"
                        : "bg-blue-600 text-white hover:bg-blue-700"
                    }`}
                  >
                    {adoptingRole === rec.id ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        Building Roadmap...
                      </>
                    ) : isGoal ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        Active Goal · Rebuild Roadmap
                      </>
                    ) : (
                      <>
                        Adopt Goal & Generate Roadmap
                        <ArrowRight className="w-3.5 h-3.5" />
                      </>
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Side-by-Side Career Path Comparison */}
      {comparedPaths.length > 0 && (
        <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200">
            <h2 className="text-base font-semibold text-slate-900">Career Path Comparison</h2>
            <p className="text-xs text-slate-500">Select up to 3 recommended paths above to compare side by side.</p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs text-slate-500">
                  <th className="py-3 px-5 font-medium">Dimension</th>
                  {comparedPaths.map((p) => (
                    <th key={p.id} className="py-3 px-5 font-semibold text-slate-900">
                      {p.title}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-xs">
                <tr>
                  <td className="py-3 px-5 font-medium text-slate-500">Profile Fit</td>
                  {comparedPaths.map((p) => (
                    <td key={p.id} className="py-3 px-5 font-mono tabular-nums font-semibold text-blue-600">
                      {p.matchScore}%
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-3 px-5 font-medium text-slate-500">Entry Compensation</td>
                  {comparedPaths.map((p) => (
                    <td key={p.id} className="py-3 px-5 font-mono tabular-nums text-slate-900">
                      {p.entrySalary}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-3 px-5 font-medium text-slate-500">Mid-Career Compensation</td>
                  {comparedPaths.map((p) => (
                    <td key={p.id} className="py-3 px-5 font-mono tabular-nums text-slate-900">
                      {p.midSalary}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-3 px-5 font-medium text-slate-500">Learning Difficulty</td>
                  {comparedPaths.map((p) => (
                    <td key={p.id} className="py-3 px-5 text-slate-700">
                      {p.difficulty} ({p.estimatedMonths} mos)
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-3 px-5 font-medium text-slate-500">Core Skill Stack</td>
                  {comparedPaths.map((p) => (
                    <td key={p.id} className="py-3 px-5 text-slate-600">
                      {p.requiredSkills.join(" · ")}
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Industry & Trending Roles Explorer */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200">
          <h2 className="text-base font-semibold text-slate-900">Industry & Trending Career Sectors</h2>
          <p className="text-xs text-slate-500">Live 2026–2027 hiring trajectory across high-growth technical and product disciplines.</p>
        </div>
        <div className="divide-y divide-slate-200">
          {INDUSTRY_TRENDS.map((trend) => (
            <div key={trend.sector} className="px-6 py-4 grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
              <div className="md:col-span-3">
                <p className="text-sm font-semibold text-slate-900">{trend.sector}</p>
                <p className="text-xs font-mono tabular-nums text-emerald-700 mt-0.5">{trend.growth}</p>
              </div>
              <div className="md:col-span-4 text-xs text-slate-700">
                <span className="text-slate-500">Core Stack: </span>
                {trend.coreStack}
              </div>
              <div className="md:col-span-5 text-xs text-slate-600">{trend.outlook}</div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
