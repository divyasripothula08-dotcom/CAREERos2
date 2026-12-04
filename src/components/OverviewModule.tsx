import { ArrowRight, BookOpen, Briefcase, Compass, FolderKanban, Map, Sparkles, Trophy, UserCheck } from "lucide-react";
import { useCareer } from "../context/CareerContext";
import { ModuleId } from "../types/career";

interface OverviewModuleProps {
  onOpenProfileEditor: () => void;
}

export function OverviewModule({ onOpenProfileEditor }: OverviewModuleProps) {
  const {
    profile,
    roadmap,
    learningResources,
    projects,
    opportunities,
    jobs,
    metrics,
    setActiveModule,
    setAgentDrawerOpen,
  } = useCareer();

  const completedCourses = learningResources.filter((r) => r.completed).length;
  const showcasedProjects = projects.filter((p) => p.showcased).length;
  const savedOpportunities = opportunities.filter((o) => o.bookmarked).length;
  const urgentDeadlines = [...opportunities]
    .sort((a, b) => a.deadline.localeCompare(b.deadline))
    .slice(0, 4);

  const weakestSkills = [...profile.skills]
    .sort((a, b) => a.level - b.level)
    .slice(0, 4);

  const journeyCards: Array<{
    id: ModuleId;
    step: string;
    question: string;
    title: string;
    answer: string;
    cta: string;
    icon: typeof Compass;
  }> = [
    {
      id: "discover",
      step: "01",
      question: "Where should I start?",
      title: "Discover",
      answer: `Target: ${profile.careerGoal} aligned with your ${profile.academicYear} profile.`,
      cta: "Explore paths",
      icon: Compass,
    },
    {
      id: "roadmap",
      step: "02",
      question: "What is next?",
      title: "Roadmap",
      answer: `${metrics.completedMilestones}/${metrics.totalMilestones} milestones done · Next: ${metrics.nextMilestoneTitle}`,
      cta: "Open timeline",
      icon: Map,
    },
    {
      id: "learn",
      step: "03",
      question: "What should I learn?",
      title: "Learn & Upskill",
      answer: `${completedCourses}/${learningResources.length} core resources finished · ${profile.streakDays}-day streak`,
      cta: "Start sprint",
      icon: BookOpen,
    },
    {
      id: "build",
      step: "04",
      question: "What can I create?",
      title: "Build & Showcase",
      answer: `${showcasedProjects} showcased projects demonstrating measurable engineering impact.`,
      cta: "Open studio",
      icon: FolderKanban,
    },
    {
      id: "opportunities",
      step: "05",
      question: "Where can I participate?",
      title: "Opportunities",
      answer: `${savedOpportunities} saved hackathons, open-source programs, and internships.`,
      cta: "Browse hub",
      icon: Trophy,
    },
    {
      id: "identity",
      step: "06",
      question: "How do I present myself?",
      title: "Professional Identity",
      answer: `Branding readiness at ${metrics.brandingScore}/100 across ATS resume and GitHub.`,
      cta: "Refine brand",
      icon: UserCheck,
    },
    {
      id: "jobs",
      step: "07",
      question: "How do I get selected?",
      title: "Internships & Jobs",
      answer: `${jobs.length} tracked roles with skill-gap breakdown and AI mock interviews.`,
      cta: "Launch prep",
      icon: Briefcase,
    },
    {
      id: "agent",
      step: "08",
      question: "How do I connect everything?",
      title: "AI Career Agent",
      answer: "Unified career co-pilot synced with your live skills, roadmap, and applications.",
      cta: "Consult agent",
      icon: Sparkles,
    },
  ];

  return (
    <div className="space-y-8">
      {/* Primary Focal Anchor */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 md:p-8 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
        <div className="space-y-2 max-w-2xl">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span>{profile.academicYear}</span>
            <span aria-hidden="true">·</span>
            <span>{profile.degree}</span>
            <span aria-hidden="true">·</span>
            <span>Active Goal: {roadmap.roleTitle}</span>
          </div>
          <h1 className="text-2xl md:text-3xl font-semibold tracking-tight text-slate-900">
            {profile.name}&rsquo;s Career Operating System
          </h1>
          <p className="text-sm md:text-base text-slate-600 leading-relaxed">
            Your highest-leverage action right now is completing{" "}
            <span className="font-medium text-slate-900">{metrics.nextMilestoneTitle}</span>{" "}
            to close your backend and system-design gap ahead of upcoming internship deadlines.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setActiveModule("roadmap")}
            className="px-4 py-2.5 text-sm font-medium bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-2"
          >
            Continue Roadmap
            <ArrowRight className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setAgentDrawerOpen(true)}
            className="px-4 py-2.5 text-sm font-medium bg-slate-100 text-slate-900 rounded-lg hover:bg-slate-200 transition-colors whitespace-nowrap shrink-0"
          >
            Ask AI Agent
          </button>
          <button
            type="button"
            onClick={onOpenProfileEditor}
            className="px-4 py-2.5 text-sm font-medium border border-slate-200 text-slate-700 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
          >
            Edit Profile
          </button>
        </div>
      </section>

      {/* 4-Column KPI Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 bg-white border border-slate-200 rounded-xl divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
        <div className="p-5">
          <p className="text-xs text-slate-500">Roadmap Progress</p>
          <p className="mt-1 text-2xl font-semibold font-mono tabular-nums text-slate-900">
            {metrics.roadmapPercent}%
          </p>
          <p className="mt-1 text-xs text-slate-500 font-mono tabular-nums">
            {metrics.completedMilestones} of {metrics.totalMilestones} milestones
          </p>
        </div>
        <div className="p-5">
          <p className="text-xs text-slate-500">Average Skill Mastery</p>
          <p className="mt-1 text-2xl font-semibold font-mono tabular-nums text-slate-900">
            {metrics.averageSkillLevel}/100
          </p>
          <p className="mt-1 text-xs text-slate-500 font-mono tabular-nums">
            {profile.skills.length} tracked skills · {profile.streakDays}d streak
          </p>
        </div>
        <div className="p-5">
          <p className="text-xs text-slate-500">Personal Branding Score</p>
          <p className="mt-1 text-2xl font-semibold font-mono tabular-nums text-slate-900">
            {metrics.brandingScore}/100
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {showcasedProjects} portfolio projects · ATS ready
          </p>
        </div>
        <div className="p-5">
          <p className="text-xs text-slate-500">Active Applications</p>
          <p className="mt-1 text-2xl font-semibold font-mono tabular-nums text-slate-900">
            {metrics.activeApplications}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {jobs.length} tracked jobs · {savedOpportunities} saved events
          </p>
        </div>
      </section>

      {/* 8-Module Connected Architecture Grid */}
      <section className="space-y-4">
        <div className="flex items-baseline justify-between">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Connected Career Ecosystem</h2>
            <p className="text-sm text-slate-600">
              Every module shares your live skill graph, project proof, and target career goal.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          {journeyCards.map((card) => {
            const Icon = card.icon;
            return (
              <button
                key={card.id}
                type="button"
                onClick={() => setActiveModule(card.id)}
                className="text-left bg-white border border-slate-200 rounded-xl p-5 hover:border-blue-300 hover:bg-slate-50/60 transition-colors flex flex-col justify-between gap-4 group"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between text-xs text-slate-500">
                    <span className="font-mono tabular-nums">{card.step}. {card.title}</span>
                    <Icon className="w-4 h-4 text-slate-400 group-hover:text-blue-600 transition-colors" />
                  </div>
                  <p className="text-sm font-semibold text-slate-900">{card.question}</p>
                  <p className="text-xs text-slate-600 leading-relaxed">{card.answer}</p>
                </div>
                <div className="flex items-center gap-1.5 text-xs font-medium text-blue-600">
                  <span>{card.cta}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Priority Skill Gaps & Upcoming Opportunity Deadlines */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">Priority Skill Gaps</h3>
              <p className="text-xs text-slate-500">Lowest mastery areas relative to {roadmap.roleTitle}</p>
            </div>
            <button
              type="button"
              onClick={() => setActiveModule("learn")}
              className="text-xs font-medium text-blue-600 hover:text-blue-700 whitespace-nowrap shrink-0"
            >
              Train skills
            </button>
          </div>
          <div className="divide-y divide-slate-200">
            {weakestSkills.map((skill) => (
              <div key={skill.name} className="px-5 py-3.5 flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-slate-900 truncate">{skill.name}</p>
                  <p className="text-xs text-slate-500">{skill.category}</p>
                </div>
                <div className="flex items-center gap-3 shrink-0 w-40">
                  <div className="flex-1 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        skill.level < 45 ? "bg-amber-600" : "bg-blue-600"
                      }`}
                      style={{ width: `${skill.level}%` }}
                    />
                  </div>
                  <span className="text-xs font-mono tabular-nums text-slate-700 w-9 text-right">
                    {skill.level}%
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">Upcoming Deadlines</h3>
              <p className="text-xs text-slate-500">Hackathons, internships, and workshops</p>
            </div>
            <button
              type="button"
              onClick={() => setActiveModule("opportunities")}
              className="text-xs font-medium text-blue-600 hover:text-blue-700 whitespace-nowrap shrink-0"
            >
              View all
            </button>
          </div>
          <div className="divide-y divide-slate-200">
            {urgentDeadlines.map((item) => (
              <div key={item.id} className="px-5 py-3.5 flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-slate-900 truncate">{item.title}</p>
                  <p className="text-xs text-slate-500 truncate">
                    {item.category} · {item.organizer} · {item.applicationStatus}
                  </p>
                </div>
                <span className="text-xs font-mono tabular-nums text-slate-700 shrink-0">
                  {item.deadline}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
