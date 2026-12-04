import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import {
  AgentMessage,
  BrandingState,
  CareerRecommendation,
  CareerRoadmap,
  JobListing,
  LearningResource,
  ModuleId,
  OpportunityItem,
  PortfolioProject,
  StudentProfile,
  StudySprint,
} from "../types/career";
import {
  INITIAL_AGENT_MESSAGES,
  INITIAL_BRANDING,
  INITIAL_JOBS,
  INITIAL_LEARNING_RESOURCES,
  INITIAL_OPPORTUNITIES,
  INITIAL_PROFILE,
  INITIAL_PROJECTS,
  INITIAL_RECOMMENDATIONS,
  INITIAL_ROADMAP,
} from "../data/seedData";

interface CareerContextValue {
  activeModule: ModuleId;
  setActiveModule: (m: ModuleId) => void;
  agentDrawerOpen: boolean;
  setAgentDrawerOpen: (open: boolean) => void;
  profile: StudentProfile;
  updateProfile: (patch: Partial<StudentProfile>) => void;
  setFullProfile: (profile: StudentProfile) => void;
  updateSkillLevel: (skillName: string, level: number, verified?: boolean) => void;
  addSkill: (skillName: string, level?: number) => void;
  recommendations: CareerRecommendation[];
  setRecommendations: (recs: CareerRecommendation[]) => void;
  discoverySummary: string;
  setDiscoverySummary: (summary: string) => void;
  roadmap: CareerRoadmap;
  setRoadmap: (roadmap: CareerRoadmap) => void;
  toggleMilestone: (milestoneId: string) => void;
  addCustomMilestone: (phaseId: string, title: string, skillTag: string, dueDate?: string) => void;
  learningResources: LearningResource[];
  toggleResourceCompleted: (id: string) => void;
  studySprint: StudySprint | null;
  setStudySprint: (sprint: StudySprint | null) => void;
  projects: PortfolioProject[];
  addProject: (project: PortfolioProject) => void;
  updateProject: (id: string, patch: Partial<PortfolioProject>) => void;
  toggleProjectMilestone: (projectId: string, milestoneId: string) => void;
  opportunities: OpportunityItem[];
  toggleOpportunityBookmark: (id: string) => void;
  setOpportunityStatus: (id: string, status: OpportunityItem["applicationStatus"]) => void;
  branding: BrandingState;
  updateBranding: (patch: Partial<BrandingState>) => void;
  jobs: JobListing[];
  updateJobStatus: (id: string, status: JobListing["status"]) => void;
  addJobListing: (job: JobListing) => void;
  agentMessages: AgentMessage[];
  setAgentMessages: React.Dispatch<React.SetStateAction<AgentMessage[]>>;
  metrics: {
    roadmapPercent: number;
    completedMilestones: number;
    totalMilestones: number;
    brandingScore: number;
    averageSkillLevel: number;
    activeApplications: number;
    nextMilestoneTitle: string;
  };
  resetWorkspace: () => void;
}

const STORAGE_KEY = "careeros_workspace_v1";

interface PersistedState {
  profile: StudentProfile;
  recommendations: CareerRecommendation[];
  discoverySummary: string;
  roadmap: CareerRoadmap;
  learningResources: LearningResource[];
  studySprint: StudySprint | null;
  projects: PortfolioProject[];
  opportunities: OpportunityItem[];
  branding: BrandingState;
  jobs: JobListing[];
  agentMessages: AgentMessage[];
}

const CareerContext = createContext<CareerContextValue | null>(null);

function loadInitialState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      return JSON.parse(raw) as PersistedState;
    }
  } catch {
    // ignore corrupted local storage
  }
  return {
    profile: INITIAL_PROFILE,
    recommendations: INITIAL_RECOMMENDATIONS,
    discoverySummary:
      "Your technical curiosity combines hands-on frontend craft with systems problem solving, making full-stack and applied AI product engineering your highest-fit tracks.",
    roadmap: INITIAL_ROADMAP,
    learningResources: INITIAL_LEARNING_RESOURCES,
    studySprint: null,
    projects: INITIAL_PROJECTS,
    opportunities: INITIAL_OPPORTUNITIES,
    branding: INITIAL_BRANDING,
    jobs: INITIAL_JOBS,
    agentMessages: INITIAL_AGENT_MESSAGES,
  };
}

export function CareerProvider({ children }: { children: React.ReactNode }) {
  const initial = useMemo(() => loadInitialState(), []);

  const [activeModule, setActiveModule] = useState<ModuleId>("overview");
  const [agentDrawerOpen, setAgentDrawerOpen] = useState(false);

  const [profile, setProfile] = useState<StudentProfile>(initial.profile);
  const [recommendations, setRecommendations] = useState<CareerRecommendation[]>(initial.recommendations);
  const [discoverySummary, setDiscoverySummary] = useState<string>(initial.discoverySummary);
  const [roadmap, setRoadmap] = useState<CareerRoadmap>(initial.roadmap);
  const [learningResources, setLearningResources] = useState<LearningResource[]>(initial.learningResources);
  const [studySprint, setStudySprint] = useState<StudySprint | null>(initial.studySprint);
  const [projects, setProjects] = useState<PortfolioProject[]>(initial.projects);
  const [opportunities, setOpportunities] = useState<OpportunityItem[]>(initial.opportunities);
  const [branding, setBranding] = useState<BrandingState>(initial.branding);
  const [jobs, setJobs] = useState<JobListing[]>(initial.jobs);
  const [agentMessages, setAgentMessages] = useState<AgentMessage[]>(initial.agentMessages);

  useEffect(() => {
    const payload: PersistedState = {
      profile,
      recommendations,
      discoverySummary,
      roadmap,
      learningResources,
      studySprint,
      projects,
      opportunities,
      branding,
      jobs,
      agentMessages,
    };
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // ignore storage quota errors
    }
  }, [
    profile,
    recommendations,
    discoverySummary,
    roadmap,
    learningResources,
    studySprint,
    projects,
    opportunities,
    branding,
    jobs,
    agentMessages,
  ]);

  const updateProfile = (patch: Partial<StudentProfile>) => {
    setProfile((prev) => ({ ...prev, ...patch }));
  };

  const setFullProfile = (nextProfile: StudentProfile) => {
    setProfile(nextProfile);
  };

  const updateSkillLevel = (skillName: string, level: number, verified?: boolean) => {
    setProfile((prev) => {
      const exists = prev.skills.some((s) => s.name.toLowerCase() === skillName.toLowerCase());
      if (!exists) {
        return {
          ...prev,
          skills: [
            ...prev.skills,
            { name: skillName, level: Math.min(100, Math.max(0, level)), category: "Systems", verified },
          ],
        };
      }
      return {
        ...prev,
        skills: prev.skills.map((s) =>
          s.name.toLowerCase() === skillName.toLowerCase()
            ? { ...s, level: Math.min(100, Math.max(0, level)), verified: verified ?? s.verified }
            : s
        ),
      };
    });
  };

  const addSkill = (skillName: string, level = 50) => {
    const trimmed = skillName.trim();
    if (!trimmed) return;
    setProfile((prev) => {
      if (prev.skills.some((s) => s.name.toLowerCase() === trimmed.toLowerCase())) return prev;
      return {
        ...prev,
        skills: [...prev.skills, { name: trimmed, level, category: "Systems" }],
      };
    });
  };

  const toggleMilestone = (milestoneId: string) => {
    let toggledSkillTag = "";
    let becomingDone = false;

    setRoadmap((prev) => ({
      ...prev,
      phases: prev.phases.map((phase) => ({
        ...phase,
        milestones: phase.milestones.map((m) => {
          if (m.id === milestoneId) {
            toggledSkillTag = m.skillTag;
            becomingDone = !m.completed;
            return { ...m, completed: !m.completed };
          }
          return m;
        }),
      })),
    }));

    if (toggledSkillTag && becomingDone) {
      setProfile((prev) => {
        const current = prev.skills.find((s) => s.name.toLowerCase() === toggledSkillTag.toLowerCase());
        const nextLevel = Math.min(100, (current?.level ?? 40) + 8);
        const updatedSkills = current
          ? prev.skills.map((s) =>
              s.name.toLowerCase() === toggledSkillTag.toLowerCase() ? { ...s, level: nextLevel } : s
            )
          : [...prev.skills, { name: toggledSkillTag, level: nextLevel, category: "Systems" as const }];
        return {
          ...prev,
          streakDays: prev.streakDays + 1,
          skills: updatedSkills,
        };
      });
    }
  };

  const addCustomMilestone = (phaseId: string, title: string, skillTag: string, dueDate = "2027-01-30") => {
    const newMilestone = {
      id: `m-custom-${Date.now()}`,
      title,
      category: "Custom Goal",
      skillTag,
      dependencies: [],
      estimatedHours: 8,
      dueDate,
      deliverable: "Verified completion in CareerOS",
      completed: false,
    };
    setRoadmap((prev) => {
      const targetExists = prev.phases.some((p) => p.id === phaseId);
      return {
        ...prev,
        phases: prev.phases.map((phase, idx) =>
          (targetExists ? phase.id === phaseId : idx === 0)
            ? { ...phase, milestones: [...phase.milestones, newMilestone] }
            : phase
        ),
      };
    });
  };

  const toggleResourceCompleted = (id: string) => {
    setLearningResources((prev) =>
      prev.map((r) => (r.id === id ? { ...r, completed: !r.completed } : r))
    );
  };

  const addProject = (project: PortfolioProject) => {
    setProjects((prev) => [project, ...prev]);
  };

  const updateProject = (id: string, patch: Partial<PortfolioProject>) => {
    setProjects((prev) => prev.map((p) => (p.id === id ? { ...p, ...patch } : p)));
  };

  const toggleProjectMilestone = (projectId: string, milestoneId: string) => {
    setProjects((prev) =>
      prev.map((p) =>
        p.id === projectId
          ? {
              ...p,
              milestones: p.milestones.map((m) =>
                m.id === milestoneId ? { ...m, done: !m.done } : m
              ),
            }
          : p
      )
    );
  };

  const toggleOpportunityBookmark = (id: string) => {
    setOpportunities((prev) =>
      prev.map((o) => (o.id === id ? { ...o, bookmarked: !o.bookmarked } : o))
    );
  };

  const setOpportunityStatus = (id: string, status: OpportunityItem["applicationStatus"]) => {
    setOpportunities((prev) =>
      prev.map((o) => (o.id === id ? { ...o, applicationStatus: status } : o))
    );
  };

  const updateBranding = (patch: Partial<BrandingState>) => {
    setBranding((prev) => ({ ...prev, ...patch }));
  };

  const updateJobStatus = (id: string, status: JobListing["status"]) => {
    setJobs((prev) => prev.map((j) => (j.id === id ? { ...j, status } : j)));
  };

  const addJobListing = (job: JobListing) => {
    setJobs((prev) => [job, ...prev]);
  };

  const metrics = useMemo(() => {
    const allMilestones = roadmap.phases.flatMap((p) => p.milestones);
    const completedMilestones = allMilestones.filter((m) => m.completed).length;
    const totalMilestones = allMilestones.length;
    const roadmapPercent = totalMilestones > 0 ? Math.round((completedMilestones / totalMilestones) * 100) : 0;

    const nextMilestone = allMilestones.find((m) => !m.completed);

    const averageSkillLevel =
      profile.skills.length > 0
        ? Math.round(profile.skills.reduce((acc, s) => acc + s.level, 0) / profile.skills.length)
        : 0;

    // Personal branding score computed transparently from real profile completeness
    let brandingPoints = 20;
    if (branding.headline.trim().length > 20) brandingPoints += 12;
    if (branding.resumeSummary.trim().length > 60) brandingPoints += 14;
    if (branding.experienceBullets.length >= 3) brandingPoints += 14;
    if (projects.filter((p) => p.showcased).length >= 2) brandingPoints += 16;
    if (profile.githubHandle && profile.linkedinUrl) brandingPoints += 10;
    if (branding.atsAudit?.atsScore) brandingPoints += Math.round(branding.atsAudit.atsScore * 0.14);
    const brandingScore = Math.min(100, brandingPoints);

    const activeApplications =
      jobs.filter((j) => j.status === "Applied" || j.status === "Interviewing" || j.status === "Offer").length +
      opportunities.filter((o) => o.applicationStatus === "Submitted" || o.applicationStatus === "Shortlisted").length;

    return {
      roadmapPercent,
      completedMilestones,
      totalMilestones,
      brandingScore,
      averageSkillLevel,
      activeApplications,
      nextMilestoneTitle: nextMilestone?.title ?? "All milestones completed",
    };
  }, [roadmap, profile, branding, projects, jobs, opportunities]);

  const resetWorkspace = () => {
    localStorage.removeItem(STORAGE_KEY);
    setProfile(INITIAL_PROFILE);
    setRecommendations(INITIAL_RECOMMENDATIONS);
    setRoadmap(INITIAL_ROADMAP);
    setLearningResources(INITIAL_LEARNING_RESOURCES);
    setStudySprint(null);
    setProjects(INITIAL_PROJECTS);
    setOpportunities(INITIAL_OPPORTUNITIES);
    setBranding(INITIAL_BRANDING);
    setJobs(INITIAL_JOBS);
    setAgentMessages(INITIAL_AGENT_MESSAGES);
  };

  return (
    <CareerContext.Provider
      value={{
        activeModule,
        setActiveModule,
        agentDrawerOpen,
        setAgentDrawerOpen,
        profile,
        updateProfile,
        setFullProfile,
        updateSkillLevel,
        addSkill,
        recommendations,
        setRecommendations,
        discoverySummary,
        setDiscoverySummary,
        roadmap,
        setRoadmap,
        toggleMilestone,
        addCustomMilestone,
        learningResources,
        toggleResourceCompleted,
        studySprint,
        setStudySprint,
        projects,
        addProject,
        updateProject,
        toggleProjectMilestone,
        opportunities,
        toggleOpportunityBookmark,
        setOpportunityStatus,
        branding,
        updateBranding,
        jobs,
        updateJobStatus,
        addJobListing,
        agentMessages,
        setAgentMessages,
        metrics,
        resetWorkspace,
      }}
    >
      {children}
    </CareerContext.Provider>
  );
}

export function useCareer() {
  const ctx = useContext(CareerContext);
  if (!ctx) throw new Error("useCareer must be used inside CareerProvider");
  return ctx;
}
