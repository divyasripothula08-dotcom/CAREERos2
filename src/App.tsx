import { useState } from "react";
import {
  BookOpen,
  Briefcase,
  Compass,
  FolderKanban,
  LayoutGrid,
  Map,
  Menu,
  Sparkles,
  Trophy,
  UserCheck,
  X,
} from "lucide-react";
import { CareerProvider, useCareer } from "./context/CareerContext";
import { ModuleId } from "./types/career";
import { OverviewModule } from "./components/OverviewModule";
import { DiscoverModule } from "./components/DiscoverModule";
import { RoadmapModule } from "./components/RoadmapModule";
import { LearnModule } from "./components/LearnModule";
import { BuildModule } from "./components/BuildModule";
import { OpportunitiesModule } from "./components/OpportunitiesModule";
import { IdentityModule } from "./components/IdentityModule";
import { JobsModule } from "./components/JobsModule";
import { AgentWorkspace } from "./components/AgentWorkspace";
import { ProfileModal } from "./components/ProfileModal";

const NAV_ITEMS: Array<{
  id: ModuleId;
  label: string;
  step?: string;
  icon: typeof LayoutGrid;
}> = [
  { id: "overview", label: "Command Center", icon: LayoutGrid },
  { id: "discover", label: "Discover", step: "01", icon: Compass },
  { id: "roadmap", label: "Roadmap", step: "02", icon: Map },
  { id: "learn", label: "Learn & Upskill", step: "03", icon: BookOpen },
  { id: "build", label: "Build & Showcase", step: "04", icon: FolderKanban },
  { id: "opportunities", label: "Opportunities", step: "05", icon: Trophy },
  { id: "identity", label: "Professional Identity", step: "06", icon: UserCheck },
  { id: "jobs", label: "Internships & Jobs", step: "07", icon: Briefcase },
  { id: "agent", label: "AI Career Agent", step: "08", icon: Sparkles },
];

function CareerOSShell() {
  const {
    activeModule,
    setActiveModule,
    agentDrawerOpen,
    setAgentDrawerOpen,
    profile,
    metrics,
  } = useCareer();

  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [avatarFailed, setAvatarFailed] = useState(false);

  const currentNav = NAV_ITEMS.find((item) => item.id === activeModule) ?? NAV_ITEMS[0];

  const handleSelectModule = (id: ModuleId) => {
    setActiveModule(id);
    setMobileNavOpen(false);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-[260px] lg:shrink-0 lg:flex-col bg-white border-r border-slate-200 sticky top-0 h-screen">
        <div className="h-[60px] px-6 border-b border-slate-200 flex items-center">
          <button
            type="button"
            onClick={() => handleSelectModule("overview")}
            className="text-lg font-bold tracking-tight text-slate-900 font-display whitespace-nowrap shrink-0"
          >
            CareerOS
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto p-3 space-y-1" aria-label="CareerOS modules">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeModule === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectModule(item.id)}
                className={`w-full flex items-center justify-between px-3 py-2.5 text-sm rounded-lg transition-colors whitespace-nowrap ${
                  active
                    ? "bg-blue-50 text-blue-700 font-semibold"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 font-medium"
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0 truncate">
                  <Icon className={`w-4 h-4 shrink-0 ${active ? "text-blue-600" : "text-slate-400"}`} />
                  <span className="truncate">{item.label}</span>
                </span>
                {item.step && (
                  <span className="text-xs font-mono tabular-nums text-slate-400 shrink-0">
                    {item.step}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Student Context Footer */}
        <div className="p-3 border-t border-slate-200">
          <button
            type="button"
            onClick={() => setProfileModalOpen(true)}
            className="w-full p-2.5 rounded-lg hover:bg-slate-100 transition-colors flex items-center gap-3 text-left"
          >
            {avatarFailed ? (
              <div className="w-9 h-9 rounded-lg bg-slate-900 text-white text-xs font-semibold flex items-center justify-center shrink-0">
                {profile.name
                  .split(" ")
                  .map((p) => p[0])
                  .join("")
                  .slice(0, 2)}
              </div>
            ) : (
              <img
                src={profile.avatarUrl}
                alt={profile.name}
                referrerPolicy="no-referrer"
                onError={() => setAvatarFailed(true)}
                className="w-9 h-9 rounded-lg object-cover border border-slate-200 shrink-0"
              />
            )}
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-slate-900 truncate">{profile.name}</p>
              <p className="text-xs text-slate-500 truncate">
                {profile.academicYear} · {profile.careerGoal}
              </p>
            </div>
          </button>
        </div>
      </aside>

      {/* Mobile Drawer Navigation */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-slate-900/40" onClick={() => setMobileNavOpen(false)} />
          <aside className="relative w-72 max-w-[85vw] bg-white h-full border-r border-slate-200 flex flex-col z-10">
            <div className="h-[60px] px-5 border-b border-slate-200 flex items-center justify-between">
              <span className="text-lg font-bold tracking-tight text-slate-900 font-display">
                CareerOS
              </span>
              <button
                type="button"
                onClick={() => setMobileNavOpen(false)}
                className="p-2 text-slate-500 hover:text-slate-900"
                aria-label="Close navigation"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto p-3 space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeModule === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectModule(item.id)}
                    className={`w-full flex items-center justify-between px-3 py-2.5 text-sm rounded-lg ${
                      active ? "bg-blue-50 text-blue-700 font-semibold" : "text-slate-600 font-medium"
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon className="w-4 h-4" />
                      <span>{item.label}</span>
                    </span>
                    {item.step && <span className="text-xs font-mono text-slate-400">{item.step}</span>}
                  </button>
                );
              })}
            </nav>
            <div className="p-3 border-t border-slate-200">
              <button
                type="button"
                onClick={() => {
                  setMobileNavOpen(false);
                  setProfileModalOpen(true);
                }}
                className="w-full px-3 py-2 text-xs font-medium text-slate-700 border border-slate-200 rounded-lg"
              >
                Edit Profile ({profile.name})
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Workspace */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-[60px] bg-white border-b border-slate-200 px-4 md:px-8 flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              className="lg:hidden p-2 -ml-2 text-slate-600 hover:text-slate-900 rounded-lg"
              aria-label="Open navigation"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-slate-400 hidden sm:inline">CareerOS</span>
              <span className="text-slate-300 hidden sm:inline" aria-hidden="true">/</span>
              <span className="font-semibold text-slate-900 truncate">{currentNav.label}</span>
              <span className="hidden md:inline text-slate-300" aria-hidden="true">·</span>
              <span className="hidden md:inline text-xs font-mono tabular-nums text-slate-500 whitespace-nowrap">
                {metrics.roadmapPercent}% Roadmap
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {activeModule !== "agent" ? (
              <button
                type="button"
                onClick={() => setAgentDrawerOpen(true)}
                className="px-4 py-2 text-xs font-medium bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
              >
                <Sparkles className="w-3.5 h-3.5" />
                AI Career Agent
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setProfileModalOpen(true)}
                className="px-4 py-2 text-xs font-medium border border-slate-200 text-slate-700 rounded-lg hover:bg-slate-50 whitespace-nowrap shrink-0"
              >
                Edit Profile
              </button>
            )}
          </div>
        </header>

        <main className="flex-1 p-4 md:p-8 max-w-7xl w-full mx-auto">
          {activeModule === "overview" && (
            <OverviewModule onOpenProfileEditor={() => setProfileModalOpen(true)} />
          )}
          {activeModule === "discover" && <DiscoverModule />}
          {activeModule === "roadmap" && <RoadmapModule />}
          {activeModule === "learn" && <LearnModule />}
          {activeModule === "build" && <BuildModule />}
          {activeModule === "opportunities" && <OpportunitiesModule />}
          {activeModule === "identity" && <IdentityModule />}
          {activeModule === "jobs" && <JobsModule />}
          {activeModule === "agent" && <AgentWorkspace />}
        </main>
      </div>

      {/* Persistent Slide-Over AI Career Agent Co-Pilot Drawer */}
      {agentDrawerOpen && activeModule !== "agent" && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div className="fixed inset-0 bg-slate-900/30" onClick={() => setAgentDrawerOpen(false)} />
          <div className="relative z-10 w-full max-w-xl bg-white h-full border-l border-slate-200 shadow-xl">
            <AgentWorkspace isDrawer onClose={() => setAgentDrawerOpen(false)} />
          </div>
        </div>
      )}

      {/* Student Profile & Persona Switcher Modal */}
      <ProfileModal open={profileModalOpen} onClose={() => setProfileModalOpen(false)} />
    </div>
  );
}

export default function App() {
  return (
    <CareerProvider>
      <CareerOSShell />
    </CareerProvider>
  );
}
