export type ModuleId =
  | "overview"
  | "discover"
  | "roadmap"
  | "learn"
  | "build"
  | "opportunities"
  | "identity"
  | "jobs"
  | "agent";

export interface SkillEntry {
  name: string;
  level: number; // 0-100
  category: "Frontend" | "Backend" | "Data & AI" | "Systems" | "Product" | "Soft Skills";
  verified?: boolean;
}

export interface StudentProfile {
  name: string;
  email: string;
  avatarUrl: string;
  university: string;
  degree: string;
  academicYear: "1st Year" | "2nd Year" | "3rd Year" | "4th Year" | "Fresh Graduate" | "Career Switcher";
  careerGoal: string;
  interests: string[];
  weaknesses: string[];
  weeklyStudyHours: number;
  streakDays: number;
  githubHandle: string;
  linkedinUrl: string;
  portfolioUrl: string;
  skills: SkillEntry[];
}

export interface CareerRecommendation {
  id: string;
  title: string;
  industry: string;
  matchScore: number;
  fitRationale: string;
  requiredSkills: string[];
  entrySalary: string;
  midSalary: string;
  futureScope: string;
  difficulty: "Beginner-Friendly" | "Moderate" | "Rigorous" | string;
  estimatedMonths: number;
}

export interface RoadmapMilestone {
  id: string;
  title: string;
  category: string;
  skillTag: string;
  dependencies: string[];
  estimatedHours: number;
  dueDate: string;
  deliverable: string;
  completed: boolean;
}

export interface RoadmapPhase {
  id: string;
  name: string;
  timeframe: string;
  description: string;
  milestones: RoadmapMilestone[];
}

export interface CareerRoadmap {
  roleTitle: string;
  overview: string;
  phases: RoadmapPhase[];
}

export interface LearningResource {
  id: string;
  title: string;
  provider: string;
  format: "Course" | "YouTube" | "Documentation" | "Coding Practice";
  skillTag: string;
  duration: string;
  difficulty: "Beginner" | "Intermediate" | "Advanced";
  url: string;
  completed: boolean;
}

export interface StudySession {
  day: string;
  topic: string;
  format: string;
  durationMinutes: number;
  task: string;
}

export interface StudySprint {
  focusTopic: string;
  weeklyGoal: string;
  sessions: StudySession[];
}

export interface QuizQuestion {
  id: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface PortfolioProject {
  id: string;
  title: string;
  difficulty: "Beginner" | "Intermediate" | "Advanced" | string;
  summary: string;
  techStack: string[];
  measurableOutcome: string;
  milestones: { id: string; text: string; done: boolean }[];
  githubUrl: string;
  liveUrl: string;
  coverImage?: string;
  showcased: boolean;
  readmeDraft?: string;
  aiFeedback?: {
    verdict: string;
    strengths: string[];
    improvements: string[];
    resumeBullet: string;
  };
}

export type OpportunityCategory =
  | "Hackathon"
  | "Internship"
  | "Open Source"
  | "Competition"
  | "Scholarship"
  | "Fellowship"
  | "Workshop"
  | "Community";

export interface OpportunityItem {
  id: string;
  title: string;
  organizer: string;
  category: OpportunityCategory;
  deadline: string;
  mode: "Remote" | "Hybrid" | "In-Person";
  eligibleYears: string[];
  requiredSkills: string[];
  rewardOrStipend: string;
  summary: string;
  url: string;
  bookmarked: boolean;
  applicationStatus: "Not Applied" | "Preparing" | "Submitted" | "Shortlisted";
}

export interface BrandingState {
  headline: string;
  resumeSummary: string;
  experienceBullets: string[];
  educationLine: string;
  certifications: string[];
  atsAudit?: {
    atsScore: number;
    summary: string;
    missingKeywords: string[];
    improvements: string[];
    rewrittenBullets: string[];
  };
  generatedAssets?: {
    linkedinHeadline: string;
    linkedinAbout: string;
    githubBio: string;
    professionalBio: string;
    coverLetter: string;
    githubChecklist: string[];
  };
}

export interface JobListing {
  id: string;
  title: string;
  company: string;
  location: string;
  type: "Internship" | "Full-Time" | "Apprenticeship";
  compensation: string;
  postedDate: string;
  requiredSkills: string[];
  description: string;
  status: "Discovered" | "Saved" | "Applied" | "Interviewing" | "Offer";
  notes?: string;
}

export interface JobMatchAnalysis {
  matchScore: number;
  verdictLabel: string;
  whyMatches: string[];
  whyNotMatch: string[];
  missingSkills: string[];
  actionPlan: string[];
}

export interface MockInterviewTurn {
  role: "interviewer" | "candidate";
  content: string;
  feedback?: {
    feedbackSummary: string;
    answerScore: number;
    strengths: string[];
    improvements: string[];
  };
}

export interface AgentSuggestedAction {
  label: string;
  targetModule: ModuleId;
  actionType: "navigate" | "add_milestone" | string;
  milestoneTitle?: string;
  milestoneSkill?: string;
}

export interface AgentMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: string;
  diagnosis?: string;
  nextBestAction?: string;
  suggestedActions?: AgentSuggestedAction[];
}
