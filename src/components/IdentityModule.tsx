import { useState } from "react";
import { Copy, FileCheck2, Loader2, Printer, Sparkles } from "lucide-react";
import { useCareer } from "../context/CareerContext";
import { BrandingState } from "../types/career";
import { postJson } from "../utils/api";

export function IdentityModule() {
  const { profile, projects, branding, updateBranding, metrics } = useCareer();

  const [tab, setTab] = useState<"resume" | "ats" | "branding">("resume");
  const [targetCompany, setTargetCompany] = useState("Vercel");
  const [loadingAts, setLoadingAts] = useState(false);
  const [loadingBrand, setLoadingBrand] = useState(false);
  const [copiedNotice, setCopiedNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const showcasedProjects = projects.filter((p) => p.showcased);

  const compiledResumeText = [
    `${profile.name} | ${profile.email} | github.com/${profile.githubHandle} | ${profile.linkedinUrl} | ${profile.portfolioUrl}`,
    `\nHEADLINE\n${branding.headline}`,
    `\nEDUCATION\n${branding.educationLine}`,
    `\nSUMMARY\n${branding.resumeSummary}`,
    `\nSKILLS\n${profile.skills.map((s) => s.name).join(", ")}`,
    `\nEXPERIENCE & LEADERSHIP\n${branding.experienceBullets.map((b) => `• ${b}`).join("\n")}`,
    `\nPROJECTS\n${showcasedProjects
      .map((p) => `• ${p.title} (${p.techStack.join(", ")}) — ${p.measurableOutcome}`)
      .join("\n")}`,
    `\nCERTIFICATIONS\n${branding.certifications.join(" · ")}`,
  ].join("\n");

  const runAtsAudit = async () => {
    setLoadingAts(true);
    setError(null);
    try {
      const audit = await postJson<BrandingState["atsAudit"]>("/api/identity/analyze", {
        mode: "ats",
        profile,
        resumeText: compiledResumeText,
        targetRole: profile.careerGoal,
      });
      updateBranding({ atsAudit: audit });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to run ATS audit.");
    } finally {
      setLoadingAts(false);
    }
  };

  const generateBrandingAssets = async () => {
    setLoadingBrand(true);
    setError(null);
    try {
      const assets = await postJson<BrandingState["generatedAssets"]>("/api/identity/analyze", {
        mode: "branding",
        profile,
        resumeText: compiledResumeText,
        targetRole: profile.careerGoal,
        companyName: targetCompany,
      });
      updateBranding({ generatedAssets: assets });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to generate personal branding copy.");
    } finally {
      setLoadingBrand(false);
    }
  };

  const copyText = (label: string, text: string) => {
    navigator.clipboard?.writeText(text);
    setCopiedNotice(label);
    setTimeout(() => setCopiedNotice(null), 2000);
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 no-print">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Professional Identity & Branding Studio</h1>
          <p className="text-sm text-slate-600 mt-1">
            Build an ATS-friendly resume, audit keyword strength, and craft cohesive LinkedIn, GitHub, and cover letter narratives.
          </p>
        </div>
        <div className="text-left md:text-right shrink-0">
          <p className="text-2xl font-semibold font-mono tabular-nums text-blue-600">{metrics.brandingScore}/100</p>
          <p className="text-xs text-slate-500">Personal Branding Score</p>
        </div>
      </div>

      {/* Mode Tabs */}
      <div className="flex items-center justify-between flex-wrap gap-3 no-print">
        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
          <button
            type="button"
            onClick={() => setTab("resume")}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              tab === "resume" ? "bg-white text-slate-900 shadow-sm" : "text-slate-600 hover:text-slate-900"
            }`}
          >
            ATS Resume Builder
          </button>
          <button
            type="button"
            onClick={() => setTab("ats")}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              tab === "ats" ? "bg-white text-slate-900 shadow-sm" : "text-slate-600 hover:text-slate-900"
            }`}
          >
            AI ATS Analyzer
          </button>
          <button
            type="button"
            onClick={() => setTab("branding")}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              tab === "branding" ? "bg-white text-slate-900 shadow-sm" : "text-slate-600 hover:text-slate-900"
            }`}
          >
            LinkedIn, GitHub & Cover Letter
          </button>
        </div>

        <div className="flex items-center gap-2">
          {copiedNotice && <span className="text-xs text-emerald-700 font-medium">Copied {copiedNotice}</span>}
          <button
            type="button"
            onClick={() => copyText("Resume Text", compiledResumeText)}
            className="px-3 py-1.5 text-xs font-medium border border-slate-200 text-slate-700 rounded-lg hover:bg-slate-50 inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Copy className="w-3.5 h-3.5" />
            Copy Plain Text
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="px-3 py-1.5 text-xs font-medium bg-slate-900 text-white rounded-lg hover:bg-slate-800 inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Printer className="w-3.5 h-3.5" />
            Print / Save PDF
          </button>
        </div>
      </div>

      {error && (
        <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-4 py-2.5 no-print">
          {error}
        </p>
      )}

      {/* TAB 1: Live ATS Resume Editor + Executive Preview */}
      {tab === "resume" && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          <div className="xl:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-4 no-print">
            <h2 className="text-base font-semibold text-slate-900">Edit Resume Content</h2>

            <label className="block space-y-1">
              <span className="text-xs font-medium text-slate-700">Headline</span>
              <input
                type="text"
                value={branding.headline}
                onChange={(e) => updateBranding({ headline: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
              />
            </label>

            <label className="block space-y-1">
              <span className="text-xs font-medium text-slate-700">Education Line</span>
              <input
                type="text"
                value={branding.educationLine}
                onChange={(e) => updateBranding({ educationLine: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
              />
            </label>

            <label className="block space-y-1">
              <span className="text-xs font-medium text-slate-700">Professional Summary</span>
              <textarea
                rows={4}
                value={branding.resumeSummary}
                onChange={(e) => updateBranding({ resumeSummary: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
              />
            </label>

            <label className="block space-y-1">
              <span className="text-xs font-medium text-slate-700">Impact Bullets (one per line)</span>
              <textarea
                rows={5}
                value={branding.experienceBullets.join("\n")}
                onChange={(e) =>
                  updateBranding({
                    experienceBullets: e.target.value.split("\n").filter((l) => l.trim().length > 0),
                  })
                }
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
              />
            </label>

            <p className="text-xs text-slate-500">
              Showcased projects from Build Studio ({showcasedProjects.length}) and verified skills ({profile.skills.length}) sync automatically into the ATS sheet.
            </p>
          </div>

          {/* Clean Single-Column ATS Document Preview */}
          <div className="xl:col-span-7 bg-white border border-slate-200 rounded-xl p-8 md:p-10 space-y-6 text-slate-900">
            <div className="border-b border-slate-300 pb-4">
              <h2 className="text-2xl font-bold tracking-tight">{profile.name}</h2>
              <p className="text-sm text-slate-700 mt-1">{branding.headline}</p>
              <p className="text-xs text-slate-500 font-mono mt-2">
                {profile.email} · github.com/{profile.githubHandle} · {profile.linkedinUrl} · {profile.portfolioUrl}
              </p>
            </div>

            <div className="space-y-1.5">
              <h3 className="text-xs font-bold tracking-wider uppercase text-slate-700">Education</h3>
              <p className="text-sm text-slate-800">{branding.educationLine}</p>
            </div>

            <div className="space-y-1.5">
              <h3 className="text-xs font-bold tracking-wider uppercase text-slate-700">Summary</h3>
              <p className="text-sm text-slate-700 leading-relaxed">{branding.resumeSummary}</p>
            </div>

            <div className="space-y-1.5">
              <h3 className="text-xs font-bold tracking-wider uppercase text-slate-700">Technical Skills</h3>
              <p className="text-sm text-slate-700">
                {profile.skills.map((s) => `${s.name}${s.verified ? " (Verified)" : ""}`).join(" · ")}
              </p>
            </div>

            <div className="space-y-2">
              <h3 className="text-xs font-bold tracking-wider uppercase text-slate-700">Experience & Leadership</h3>
              <ul className="list-disc pl-5 space-y-1.5 text-sm text-slate-700">
                {branding.experienceBullets.map((b, i) => (
                  <li key={i}>{b}</li>
                ))}
              </ul>
            </div>

            <div className="space-y-2">
              <h3 className="text-xs font-bold tracking-wider uppercase text-slate-700">Selected Projects</h3>
              <div className="space-y-2.5">
                {showcasedProjects.map((p) => (
                  <div key={p.id}>
                    <p className="text-sm font-semibold text-slate-900">
                      {p.title}{" "}
                      <span className="font-normal text-xs text-slate-500">
                        ({p.techStack.join(", ")})
                      </span>
                    </p>
                    <p className="text-xs text-slate-700 mt-0.5">{p.measurableOutcome}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: AI ATS Analyzer */}
      {tab === "ats" && (
        <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">ATS Compatibility Audit for {profile.careerGoal}</h2>
              <p className="text-xs text-slate-500">
                Analyzes keyword coverage, measurable impact density, and recruiter readability.
              </p>
            </div>
            <button
              type="button"
              disabled={loadingAts}
              onClick={runAtsAudit}
              className="px-4 py-2 text-xs font-medium bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-60 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              {loadingAts ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <FileCheck2 className="w-3.5 h-3.5" />}
              Run ATS Analysis
            </button>
          </div>

          {branding.atsAudit ? (
            <div className="space-y-6 pt-2 border-t border-slate-200">
              <div className="flex flex-col sm:flex-row sm:items-center gap-6">
                <div>
                  <p className="text-xs text-slate-500">ATS Compatibility Score</p>
                  <p className="text-3xl font-semibold font-mono tabular-nums text-blue-600 mt-1">
                    {branding.atsAudit.atsScore}/100
                  </p>
                </div>
                <p className="text-sm text-slate-700 flex-1">{branding.atsAudit.summary}</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="border border-slate-200 rounded-lg p-4 space-y-2">
                  <h3 className="text-xs font-semibold text-slate-900">Missing High-Signal Keywords</h3>
                  <p className="text-xs text-amber-800 leading-relaxed">
                    {branding.atsAudit.missingKeywords.join(" · ")}
                  </p>
                </div>
                <div className="border border-slate-200 rounded-lg p-4 space-y-2">
                  <h3 className="text-xs font-semibold text-slate-900">Structural Improvements</h3>
                  <ul className="list-disc pl-4 space-y-1 text-xs text-slate-700">
                    {branding.atsAudit.improvements.map((imp, i) => (
                      <li key={i}>{imp}</li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="border border-slate-200 rounded-lg p-4 space-y-2.5 bg-slate-50">
                <h3 className="text-xs font-semibold text-slate-900">Upgraded Action-Metric Bullet Rewrites</h3>
                <ul className="list-disc pl-4 space-y-1.5 text-xs text-slate-800">
                  {branding.atsAudit.rewrittenBullets.map((b, i) => (
                    <li key={i}>{b}</li>
                  ))}
                </ul>
              </div>
            </div>
          ) : (
            <div className="p-8 text-center border border-dashed border-slate-200 rounded-lg text-sm text-slate-500">
              Click &ldquo;Run ATS Analysis&rdquo; to evaluate your live resume against {profile.careerGoal} hiring rubrics.
            </div>
          )}
        </section>
      )}

      {/* TAB 3: LinkedIn, GitHub & Cover Letter Studio */}
      {tab === "branding" && (
        <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">LinkedIn, GitHub & Cover Letter Generator</h2>
              <p className="text-xs text-slate-500">
                Generate tailored personal branding copy grounded in your projects and skills.
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <input
                type="text"
                placeholder="Target company"
                value={targetCompany}
                onChange={(e) => setTargetCompany(e.target.value)}
                className="px-3 py-2 text-sm border border-slate-200 rounded-lg w-44"
              />
              <button
                type="button"
                disabled={loadingBrand}
                onClick={generateBrandingAssets}
                className="px-4 py-2 text-xs font-medium bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-60 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
              >
                {loadingBrand ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                Generate Brand Kit
              </button>
            </div>
          </div>

          {branding.generatedAssets ? (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pt-2 border-t border-slate-200">
              <div className="space-y-4">
                <div className="border border-slate-200 rounded-lg p-4 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-semibold text-slate-900">LinkedIn Headline</h3>
                    <button
                      type="button"
                      onClick={() => copyText("LinkedIn Headline", branding.generatedAssets!.linkedinHeadline)}
                      className="text-xs text-blue-600 hover:text-blue-700"
                    >
                      Copy
                    </button>
                  </div>
                  <p className="text-sm text-slate-800">{branding.generatedAssets.linkedinHeadline}</p>
                </div>

                <div className="border border-slate-200 rounded-lg p-4 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-semibold text-slate-900">LinkedIn About Section</h3>
                    <button
                      type="button"
                      onClick={() => copyText("LinkedIn About", branding.generatedAssets!.linkedinAbout)}
                      className="text-xs text-blue-600 hover:text-blue-700"
                    >
                      Copy
                    </button>
                  </div>
                  <p className="text-xs text-slate-700 whitespace-pre-line leading-relaxed">
                    {branding.generatedAssets.linkedinAbout}
                  </p>
                </div>

                <div className="border border-slate-200 rounded-lg p-4 space-y-2">
                  <h3 className="text-xs font-semibold text-slate-900">GitHub Profile Optimization Checklist</h3>
                  <p className="text-xs text-slate-700 bg-slate-50 p-2.5 rounded border border-slate-200">
                    Bio: {branding.generatedAssets.githubBio}
                  </p>
                  <ul className="list-disc pl-4 space-y-1 text-xs text-slate-700">
                    {branding.generatedAssets.githubChecklist.map((item, idx) => (
                      <li key={idx}>{item}</li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="space-y-4">
                <div className="border border-slate-200 rounded-lg p-4 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-semibold text-slate-900">Portfolio & Speaker Bio</h3>
                    <button
                      type="button"
                      onClick={() => copyText("Bio", branding.generatedAssets!.professionalBio)}
                      className="text-xs text-blue-600 hover:text-blue-700"
                    >
                      Copy
                    </button>
                  </div>
                  <p className="text-xs text-slate-700 leading-relaxed">{branding.generatedAssets.professionalBio}</p>
                </div>

                <div className="border border-slate-200 rounded-lg p-4 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-semibold text-slate-900">Tailored Cover Letter ({targetCompany})</h3>
                    <button
                      type="button"
                      onClick={() => copyText("Cover Letter", branding.generatedAssets!.coverLetter)}
                      className="text-xs text-blue-600 hover:text-blue-700"
                    >
                      Copy
                    </button>
                  </div>
                  <p className="text-xs text-slate-700 whitespace-pre-line leading-relaxed">
                    {branding.generatedAssets.coverLetter}
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <div className="p-8 text-center border border-dashed border-slate-200 rounded-lg text-sm text-slate-500">
              Enter a target company and click &ldquo;Generate Brand Kit&rdquo; to craft your LinkedIn, GitHub, bio, and cover letter assets.
            </div>
          )}
        </section>
      )}
    </div>
  );
}
