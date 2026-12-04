import { useState } from "react";
import { Bookmark, ExternalLink, Loader2, Sparkles } from "lucide-react";
import { useCareer } from "../context/CareerContext";
import { OpportunityCategory, OpportunityItem } from "../types/career";
import { postJson } from "../utils/api";

const CATEGORIES: Array<"All" | "Bookmarked" | OpportunityCategory> = [
  "All",
  "Bookmarked",
  "Hackathon",
  "Internship",
  "Open Source",
  "Competition",
  "Scholarship",
  "Workshop",
];

interface AiPick {
  opportunityId: string;
  reason: string;
  prepTip: string;
}

export function OpportunitiesModule() {
  const { profile, opportunities, toggleOpportunityBookmark, setOpportunityStatus } = useCareer();

  const [categoryFilter, setCategoryFilter] = useState<"All" | "Bookmarked" | OpportunityCategory>("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [onlyEligible, setOnlyEligible] = useState(false);
  const [aiPicks, setAiPicks] = useState<AiPick[]>([]);
  const [loadingPicks, setLoadingPicks] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const ownedSkillSet = new Set(profile.skills.map((s) => s.name.toLowerCase()));

  const checkEligibility = (item: OpportunityItem) => {
    const yearMatch = item.eligibleYears.includes(profile.academicYear);
    const matchedSkills = item.requiredSkills.filter((req) =>
      Array.from(ownedSkillSet).some(
        (owned) => owned.includes(req.toLowerCase()) || req.toLowerCase().includes(owned)
      )
    );
    return {
      eligible: yearMatch,
      matchedCount: matchedSkills.length,
      totalRequired: item.requiredSkills.length,
    };
  };

  const filtered = opportunities.filter((item) => {
    const matchesCat =
      categoryFilter === "All"
        ? true
        : categoryFilter === "Bookmarked"
        ? item.bookmarked
        : item.category === categoryFilter;
    const matchesSearch =
      !searchQuery.trim() ||
      item.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.organizer.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.summary.toLowerCase().includes(searchQuery.toLowerCase());
    const elig = checkEligibility(item);
    return matchesCat && matchesSearch && (!onlyEligible || elig.eligible);
  });

  const runRecommendations = async () => {
    setLoadingPicks(true);
    setError(null);
    try {
      const data = await postJson<{ picks: AiPick[] }>("/api/opportunities/recommend", {
        profile,
        opportunities,
      });
      if (data.picks?.length) setAiPicks(data.picks);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to rank opportunities.");
    } finally {
      setLoadingPicks(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Opportunity Discovery Hub</h1>
          <p className="text-sm text-slate-600 mt-1">
            Hackathons, open-source fellowships, scholarships, competitions, and workshops checked against your eligibility.
          </p>
        </div>
        <button
          type="button"
          disabled={loadingPicks}
          onClick={runRecommendations}
          className="px-4 py-2 text-xs font-medium bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-60 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
        >
          {loadingPicks ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
          Rank Best Fit For Me
        </button>
      </div>

      {error && (
        <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-4 py-2.5">
          {error}
        </p>
      )}

      {/* Personalized AI Picks */}
      {aiPicks.length > 0 && (
        <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-6 py-4 bg-slate-50 border-b border-slate-200">
            <h2 className="text-sm font-semibold text-slate-900">
              Top Recommended Opportunities for {profile.name} ({profile.academicYear})
            </h2>
          </div>
          <div className="divide-y divide-slate-200">
            {aiPicks.map((pick) => {
              const opp = opportunities.find((o) => o.id === pick.opportunityId);
              if (!opp) return null;
              return (
                <div key={pick.opportunityId} className="px-6 py-4 space-y-1">
                  <div className="flex items-center justify-between gap-4">
                    <p className="text-sm font-semibold text-slate-900">{opp.title}</p>
                    <span className="text-xs font-mono tabular-nums text-slate-500">Due {opp.deadline}</span>
                  </div>
                  <p className="text-xs text-slate-700">{pick.reason}</p>
                  <p className="text-xs text-blue-700">Prep Tip: {pick.prepTip}</p>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Search & Category Filter Bar */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex flex-col xl:flex-row xl:items-center justify-between gap-4">
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  categoryFilter === cat
                    ? "bg-white text-slate-900 shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer whitespace-nowrap">
              <input
                type="checkbox"
                checked={onlyEligible}
                onChange={(e) => setOnlyEligible(e.target.checked)}
                className="rounded border-slate-300 text-blue-600 focus:ring-blue-600"
              />
              Eligible for {profile.academicYear} only
            </label>
            <input
              type="text"
              placeholder="Search opportunities..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="px-3.5 py-1.5 text-sm border border-slate-200 rounded-lg w-full sm:w-56 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
        </div>

        {/* Opportunity Rows */}
        <div className="divide-y divide-slate-200">
          {filtered.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              No opportunities match your current filter. Clear search or category filter to view all listings.
            </div>
          ) : (
            filtered.map((item) => {
              const elig = checkEligibility(item);
              return (
                <div key={item.id} className="p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <span className="font-medium text-slate-700">{item.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>{item.organizer}</span>
                      <span aria-hidden="true">·</span>
                      <span>{item.mode}</span>
                      <span aria-hidden="true">·</span>
                      <span className={elig.eligible ? "text-emerald-700 font-medium" : "text-amber-700 font-medium"}>
                        {elig.eligible ? `Eligible (${profile.academicYear})` : `Open to ${item.eligibleYears.join(", ")}`}
                      </span>
                    </div>

                    <h3 className="text-base font-semibold text-slate-900">{item.title}</h3>
                    <p className="text-sm text-slate-600 leading-relaxed max-w-3xl">{item.summary}</p>

                    <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 pt-1">
                      <span className="font-medium text-slate-800">{item.rewardOrStipend}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        Skill overlap: {elig.matchedCount}/{elig.totalRequired} ({item.requiredSkills.join(", ")})
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                    <span className="text-xs font-mono tabular-nums text-slate-700 mr-1">
                      Due {item.deadline}
                    </span>

                    <select
                      value={item.applicationStatus}
                      onChange={(e) =>
                        setOpportunityStatus(item.id, e.target.value as OpportunityItem["applicationStatus"])
                      }
                      aria-label={`Application status for ${item.title}`}
                      className="px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-white text-slate-700"
                    >
                      <option value="Not Applied">Not Applied</option>
                      <option value="Preparing">Preparing</option>
                      <option value="Submitted">Submitted</option>
                      <option value="Shortlisted">Shortlisted</option>
                    </select>

                    <button
                      type="button"
                      onClick={() => toggleOpportunityBookmark(item.id)}
                      className={`p-2 rounded-lg border transition-colors ${
                        item.bookmarked
                          ? "border-blue-600 bg-blue-50 text-blue-600"
                          : "border-slate-200 text-slate-500 hover:text-slate-900"
                      }`}
                      aria-label={`Bookmark ${item.title}`}
                    >
                      <Bookmark className="w-4 h-4" />
                    </button>

                    <a
                      href={item.url}
                      target="_blank"
                      rel="noreferrer"
                      className="px-3 py-1.5 text-xs font-medium border border-slate-200 text-slate-700 rounded-lg hover:bg-slate-50 inline-flex items-center gap-1 whitespace-nowrap"
                    >
                      Apply
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </section>
    </div>
  );
}
