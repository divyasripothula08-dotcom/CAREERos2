import "dotenv/config";
import express, { Request, Response } from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, ThinkingLevel, Type } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MODEL = "gemini-4-hydrogen";

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
    throw new Error("GEMINI_API_KEY is not configured. Please add it in Settings > Secrets.");
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

function handleGeminiError(res: Response, err: unknown) {
  const message = err instanceof Error ? err.message : "Unexpected server error";
  const status = message.includes("GEMINI_API_KEY") ? 503 : 500;
  res.status(status).json({ error: message });
}

function parseJsonSafe<T>(raw: string | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw.trim()) as T;
  } catch {
    return fallback;
  }
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "2mb" }));

  // 1. Career Discovery Engine (Top 5 Personalized Career Paths)
  app.post("/api/discover", async (req: Request, res: Response) => {
    try {
      const { profile, assessment } = req.body ?? {};
      if (!profile || !assessment) {
        res.status(400).json({ error: "Missing profile or assessment payload." });
        return;
      }

      const ai = getGeminiClient();
      const response = await ai.models.generateContent({
        model: MODEL,
        contents: `Analyze this student profile and career assessment to recommend the top 5 personalized career paths.
Student Profile: ${JSON.stringify(profile)}
Assessment Answers: ${JSON.stringify(assessment)}`,
        config: {
          systemInstruction:
            "You are CareerOS Discovery Engine. Recommend exactly 5 distinct, realistic career paths tailored to the student's background, aptitude, interests, and goals. Be specific with skills, realistic salary ranges in USD, concrete future outlook, and ramp-up difficulty.",
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              summary: { type: Type.STRING, description: "2-sentence synthesis of the student's career archetype." },
              recommendations: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    id: { type: Type.STRING },
                    title: { type: Type.STRING },
                    industry: { type: Type.STRING },
                    matchScore: { type: Type.INTEGER },
                    fitRationale: { type: Type.STRING },
                    requiredSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
                    entrySalary: { type: Type.STRING },
                    midSalary: { type: Type.STRING },
                    futureScope: { type: Type.STRING },
                    difficulty: { type: Type.STRING, description: "Beginner-Friendly, Moderate, or Rigorous" },
                    estimatedMonths: { type: Type.INTEGER },
                  },
                  required: [
                    "id",
                    "title",
                    "industry",
                    "matchScore",
                    "fitRationale",
                    "requiredSkills",
                    "entrySalary",
                    "midSalary",
                    "futureScope",
                    "difficulty",
                    "estimatedMonths",
                  ],
                },
              },
            },
            required: ["summary", "recommendations"],
          },
        },
      });

      const data = parseJsonSafe(response.text, { summary: "", recommendations: [] });
      res.json(data);
    } catch (err) {
      handleGeminiError(res, err);
    }
  });

  // 2. Personalized Career Roadmap Generator & Adaptive Updater
  app.post("/api/roadmap", async (req: Request, res: Response) => {
    try {
      const { profile, targetRole, mode = "generate", currentRoadmap } = req.body ?? {};
      if (!targetRole || typeof targetRole !== "string") {
        res.status(400).json({ error: "Target role is required." });
        return;
      }

      const ai = getGeminiClient();
      const prompt =
        mode === "adapt"
          ? `Adapt and refine the student's roadmap for "${targetRole}" based on their latest progress and weaknesses.
Profile: ${JSON.stringify(profile)}
Current Roadmap Progress: ${JSON.stringify(currentRoadmap)}`
          : `Generate a comprehensive beginner-to-industry-ready career roadmap for "${targetRole}".
Student Profile: ${JSON.stringify(profile)}
Include clear phases covering foundations, core technical/domain skills, real-world projects, portfolio development, internship prep, and interview readiness.`;

      const response = await ai.models.generateContent({
        model: MODEL,
        contents: prompt,
        config: {
          systemInstruction:
            "You are CareerOS Roadmap Architect. Return 4 sequential phases with 3-4 actionable milestones each. Include explicit skill dependencies, realistic weekly/monthly timeframes, and target deadlines formatted as YYYY-MM-DD starting from December 2026.",
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              roleTitle: { type: Type.STRING },
              overview: { type: Type.STRING },
              phases: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    id: { type: Type.STRING },
                    name: { type: Type.STRING },
                    timeframe: { type: Type.STRING },
                    description: { type: Type.STRING },
                    milestones: {
                      type: Type.ARRAY,
                      items: {
                        type: Type.OBJECT,
                        properties: {
                          id: { type: Type.STRING },
                          title: { type: Type.STRING },
                          category: { type: Type.STRING },
                          skillTag: { type: Type.STRING },
                          dependencies: { type: Type.ARRAY, items: { type: Type.STRING } },
                          estimatedHours: { type: Type.INTEGER },
                          dueDate: { type: Type.STRING },
                          deliverable: { type: Type.STRING },
                        },
                        required: [
                          "id",
                          "title",
                          "category",
                          "skillTag",
                          "dependencies",
                          "estimatedHours",
                          "dueDate",
                          "deliverable",
                        ],
                      },
                    },
                  },
                  required: ["id", "name", "timeframe", "description", "milestones"],
                },
              },
            },
            required: ["roleTitle", "overview", "phases"],
          },
        },
      });

      const data = parseJsonSafe(response.text, { roleTitle: targetRole, overview: "", phases: [] });
      res.json(data);
    } catch (err) {
      handleGeminiError(res, err);
    }
  });

  // 3a. AI Learning Hub - Study Plan
  app.post("/api/learn/study-plan", async (req: Request, res: Response) => {
    try {
      const { profile, focusSkill, hoursPerWeek = 10 } = req.body ?? {};
      const ai = getGeminiClient();
      const response = await ai.models.generateContent({
        model: MODEL,
        contents: `Create a focused 7-day study sprint for skill "${focusSkill || profile?.careerGoal || "Full Stack Development"}" with ${hoursPerWeek} hours/week budget.
Student Profile: ${JSON.stringify(profile)}`,
        config: {
          systemInstruction:
            "You are CareerOS Learning Coach. Create an actionable 7-day study sprint mixing documentation, video/course study, and hands-on coding practice.",
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              focusTopic: { type: Type.STRING },
              weeklyGoal: { type: Type.STRING },
              sessions: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    day: { type: Type.STRING },
                    topic: { type: Type.STRING },
                    format: { type: Type.STRING },
                    durationMinutes: { type: Type.INTEGER },
                    task: { type: Type.STRING },
                  },
                  required: ["day", "topic", "format", "durationMinutes", "task"],
                },
              },
            },
            required: ["focusTopic", "weeklyGoal", "sessions"],
          },
        },
      });

      res.json(parseJsonSafe(response.text, { focusTopic: "", weeklyGoal: "", sessions: [] }));
    } catch (err) {
      handleGeminiError(res, err);
    }
  });

  // 3b. AI Learning Hub - Skill Quiz Generator
  app.post("/api/learn/quiz", async (req: Request, res: Response) => {
    try {
      const { skill, level = "Intermediate" } = req.body ?? {};
      if (!skill || typeof skill !== "string") {
        res.status(400).json({ error: "Skill is required." });
        return;
      }

      const ai = getGeminiClient();
      const response = await ai.models.generateContent({
        model: MODEL,
        contents: `Generate a 4-question practical skill assessment quiz for "${skill}" at the "${level}" level.`,
        config: {
          systemInstruction:
            "Create 4 crisp multiple-choice diagnostic questions that test real engineering/domain reasoning, not trivia. Include clear 1-sentence explanations.",
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              skill: { type: Type.STRING },
              questions: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    id: { type: Type.STRING },
                    prompt: { type: Type.STRING },
                    options: { type: Type.ARRAY, items: { type: Type.STRING } },
                    correctIndex: { type: Type.INTEGER },
                    explanation: { type: Type.STRING },
                  },
                  required: ["id", "prompt", "options", "correctIndex", "explanation"],
                },
              },
            },
            required: ["skill", "questions"],
          },
        },
      });

      res.json(parseJsonSafe(response.text, { skill, questions: [] }));
    } catch (err) {
      handleGeminiError(res, err);
    }
  });

  // 4a. Project Studio - AI Project Ideas
  app.post("/api/build/ideas", async (req: Request, res: Response) => {
    try {
      const { profile, level = "All" } = req.body ?? {};
      const ai = getGeminiClient();
      const response = await ai.models.generateContent({
        model: MODEL,
        contents: `Generate 3 standout portfolio project ideas (one Beginner, one Intermediate, one Advanced, or focused on ${level}) for a student targeting "${profile?.careerGoal || "Full Stack Developer"}".
Current Skills: ${JSON.stringify(profile?.skills || [])}`,
        config: {
          systemInstruction:
            "You are CareerOS Project Studio. Propose realistic, resume-worthy projects with concrete measurable outcomes, recommended tech stacks, and 4 implementation milestones each.",
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              ideas: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    title: { type: Type.STRING },
                    difficulty: { type: Type.STRING },
                    summary: { type: Type.STRING },
                    techStack: { type: Type.ARRAY, items: { type: Type.STRING } },
                    measurableOutcome: { type: Type.STRING },
                    milestones: { type: Type.ARRAY, items: { type: Type.STRING } },
                  },
                  required: ["title", "difficulty", "summary", "techStack", "measurableOutcome", "milestones"],
                },
              },
            },
            required: ["ideas"],
          },
        },
      });

      res.json(parseJsonSafe(response.text, { ideas: [] }));
    } catch (err) {
      handleGeminiError(res, err);
    }
  });

  // 4b. Project Studio - AI Critique & README Documentation
  app.post("/api/build/feedback", async (req: Request, res: Response) => {
    try {
      const { project, mode = "feedback" } = req.body ?? {};
      if (!project) {
        res.status(400).json({ error: "Project data is required." });
        return;
      }

      const ai = getGeminiClient();
      if (mode === "readme") {
        const response = await ai.models.generateContent({
          model: MODEL,
          contents: `Write a crisp, production-grade GitHub README.md for this student project:\n${JSON.stringify(project)}`,
          config: {
            systemInstruction:
              "Produce clean Markdown documentation with Overview, Architecture, Tech Stack, Key Engineering Highlights, Setup Instructions, and Measurable Impact.",
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          },
        });
        res.json({ readme: response.text ?? "" });
        return;
      }

      const response = await ai.models.generateContent({
        model: MODEL,
        contents: `Evaluate this portfolio project and give concrete engineering, UX, and hiring-signal feedback:\n${JSON.stringify(project)}`,
        config: {
          systemInstruction:
            "Act as a Senior Hiring Manager reviewing a student portfolio project. Return strengths, specific architectural/UX improvements, and resume bullet suggestions.",
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              verdict: { type: Type.STRING },
              strengths: { type: Type.ARRAY, items: { type: Type.STRING } },
              improvements: { type: Type.ARRAY, items: { type: Type.STRING } },
              resumeBullet: { type: Type.STRING },
            },
            required: ["verdict", "strengths", "improvements", "resumeBullet"],
          },
        },
      });
      res.json(parseJsonSafe(response.text, { verdict: "", strengths: [], improvements: [], resumeBullet: "" }));
    } catch (err) {
      handleGeminiError(res, err);
    }
  });

  // 5. Opportunities - Personalized AI Recommendations
  app.post("/api/opportunities/recommend", async (req: Request, res: Response) => {
    try {
      const { profile, opportunities } = req.body ?? {};
      const ai = getGeminiClient();
      const response = await ai.models.generateContent({
        model: MODEL,
        contents: `Rank the top 4 opportunities for this student and explain eligibility and strategic value for each.
Profile: ${JSON.stringify(profile)}
Opportunities: ${JSON.stringify(opportunities)}`,
        config: {
          systemInstruction:
            "Select the 4 highest-ROI opportunities from the provided list based on the student's academic year, skills, and target career goal.",
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              picks: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    opportunityId: { type: Type.STRING },
                    reason: { type: Type.STRING },
                    prepTip: { type: Type.STRING },
                  },
                  required: ["opportunityId", "reason", "prepTip"],
                },
              },
            },
            required: ["picks"],
          },
        },
      });

      res.json(parseJsonSafe(response.text, { picks: [] }));
    } catch (err) {
      handleGeminiError(res, err);
    }
  });

  // 6. Professional Identity - ATS Resume Audit & Personal Branding Generator
  app.post("/api/identity/analyze", async (req: Request, res: Response) => {
    try {
      const { mode = "ats", profile, resumeText, targetRole, companyName } = req.body ?? {};
      const ai = getGeminiClient();

      if (mode === "ats") {
        const response = await ai.models.generateContent({
          model: MODEL,
          contents: `Perform a thorough ATS compatibility audit of this student resume for the role "${targetRole || profile?.careerGoal}".
Resume Content:\n${resumeText}
Student Profile:\n${JSON.stringify(profile)}`,
          config: {
            systemInstruction:
              "You are an ATS and Technical Recruiter analyzer. Score ATS readiness 0-100, list missing high-value keywords, identify weak bullets, and provide 3 concrete upgraded bullet rewrites.",
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                atsScore: { type: Type.INTEGER },
                summary: { type: Type.STRING },
                missingKeywords: { type: Type.ARRAY, items: { type: Type.STRING } },
                improvements: { type: Type.ARRAY, items: { type: Type.STRING } },
                rewrittenBullets: { type: Type.ARRAY, items: { type: Type.STRING } },
              },
              required: ["atsScore", "summary", "missingKeywords", "improvements", "rewrittenBullets"],
            },
          },
        });
        res.json(parseJsonSafe(response.text, {}));
        return;
      }

      const response = await ai.models.generateContent({
        model: MODEL,
        contents: `Generate optimized personal branding assets for this student targeting "${targetRole || profile?.careerGoal}"${companyName ? ` and applying to "${companyName}"` : ""}.
Profile: ${JSON.stringify(profile)}
Resume/Experience Context: ${resumeText || ""}`,
        config: {
          systemInstruction:
            "Produce sharp, authentic, zero-cliché personal branding copy tailored for recruiters and hiring managers.",
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              linkedinHeadline: { type: Type.STRING },
              linkedinAbout: { type: Type.STRING },
              githubBio: { type: Type.STRING },
              professionalBio: { type: Type.STRING },
              coverLetter: { type: Type.STRING },
              githubChecklist: { type: Type.ARRAY, items: { type: Type.STRING } },
            },
            required: [
              "linkedinHeadline",
              "linkedinAbout",
              "githubBio",
              "professionalBio",
              "coverLetter",
              "githubChecklist",
            ],
          },
        },
      });
      res.json(parseJsonSafe(response.text, {}));
    } catch (err) {
      handleGeminiError(res, err);
    }
  });

  // 7a. Internships & Jobs - Job Description Matching & Skill Gap Analysis
  app.post("/api/jobs/match", async (req: Request, res: Response) => {
    try {
      const { profile, jobTitle, company, jobDescription, resumeText } = req.body ?? {};
      if (!jobDescription) {
        res.status(400).json({ error: "Job description is required." });
        return;
      }

      const ai = getGeminiClient();
      const response = await ai.models.generateContent({
        model: MODEL,
        contents: `Evaluate how well this student matches the role "${jobTitle || "Target Role"}" at "${company || "Target Company"}".
Job Description:\n${jobDescription}
Student Profile:\n${JSON.stringify(profile)}
Resume Summary:\n${resumeText || ""}`,
        config: {
          systemInstruction:
            "Explain transparently WHY the student matches or falls short of the job requirements, identify exact skill/ATS gaps, and recommend concrete actions across learning, projects, and resume tailoring.",
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              matchScore: { type: Type.INTEGER },
              verdictLabel: { type: Type.STRING },
              whyMatches: { type: Type.ARRAY, items: { type: Type.STRING } },
              whyNotMatch: { type: Type.ARRAY, items: { type: Type.STRING } },
              missingSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
              actionPlan: { type: Type.ARRAY, items: { type: Type.STRING } },
            },
            required: ["matchScore", "verdictLabel", "whyMatches", "whyNotMatch", "missingSkills", "actionPlan"],
          },
        },
      });

      res.json(parseJsonSafe(response.text, {}));
    } catch (err) {
      handleGeminiError(res, err);
    }
  });

  // 7b. Internships & Jobs - AI Mock Interview Simulator
  app.post("/api/jobs/interview", async (req: Request, res: Response) => {
    try {
      const { profile, roleTitle, interviewType = "Technical", history = [], answer } = req.body ?? {};
      const ai = getGeminiClient();

      const prompt = answer
        ? `Role: ${roleTitle} | Mode: ${interviewType}
Student Profile: ${JSON.stringify(profile)}
Conversation so far: ${JSON.stringify(history)}
Candidate's latest answer: "${answer}"
Evaluate the candidate's answer constructively (score 1-10, strengths, improvements) and ask the next realistic ${interviewType} interview question.`
        : `Start a ${interviewType} mock interview for the role "${roleTitle || profile?.careerGoal}".
Student Profile: ${JSON.stringify(profile)}
Greet briefly as the interviewer and ask the first focused ${interviewType} question.`;

      const response = await ai.models.generateContent({
        model: MODEL,
        contents: prompt,
        config: {
          systemInstruction:
            "You are a calibrated Technical/HR Interviewer at a top technology firm. Keep questions realistic, concise, and tailored to a college student / fresh graduate. Provide direct, actionable feedback on each answer.",
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              feedbackSummary: { type: Type.STRING },
              answerScore: { type: Type.INTEGER },
              strengths: { type: Type.ARRAY, items: { type: Type.STRING } },
              improvements: { type: Type.ARRAY, items: { type: Type.STRING } },
              nextQuestion: { type: Type.STRING },
            },
            required: ["feedbackSummary", "answerScore", "strengths", "improvements", "nextQuestion"],
          },
        },
      });

      res.json(parseJsonSafe(response.text, {}));
    } catch (err) {
      handleGeminiError(res, err);
    }
  });

  // 8. AI Career Agent - The Brain of CareerOS
  app.post("/api/agent", async (req: Request, res: Response) => {
    try {
      const { message, history = [], workspaceSnapshot } = req.body ?? {};
      if (!message || typeof message !== "string") {
        res.status(400).json({ error: "Message is required." });
        return;
      }

      const ai = getGeminiClient();
      const response = await ai.models.generateContent({
        model: MODEL,
        contents: `Live Student CareerOS Context:
${JSON.stringify(workspaceSnapshot)}

Recent Conversation:
${JSON.stringify(history.slice(-6))}

Student Message:
"${message}"`,
        config: {
          systemInstruction: `You are the AI Career Agent inside CareerOS — the unifying intelligence connecting all 7 modules (Discover, Roadmap, Learn & Upskill, Build & Showcase, Opportunities, Professional Identity, and Internships & Jobs).
Always ground your answer in the student's actual skills, career goal, roadmap progress, projects, branding score, and saved opportunities provided in Live Student CareerOS Context.
Be direct, encouraging, structured, and tactical.
Also return 1-3 executable suggestedActions linking to modules ('discover' | 'roadmap' | 'learn' | 'build' | 'opportunities' | 'identity' | 'jobs'). If helpful, include an optional newMilestone object so the student can click one button to add your recommended milestone directly to their roadmap.`,
          thinkingConfig: { thinkingLevel: ThinkingLevel.HIGH },
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              reply: { type: Type.STRING },
              diagnosis: { type: Type.STRING, description: "Short 1-sentence assessment of current bottleneck or leverage point." },
              nextBestAction: { type: Type.STRING },
              suggestedActions: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    label: { type: Type.STRING },
                    targetModule: { type: Type.STRING },
                    actionType: { type: Type.STRING, description: "navigate or add_milestone" },
                    milestoneTitle: { type: Type.STRING },
                    milestoneSkill: { type: Type.STRING },
                  },
                  required: ["label", "targetModule", "actionType"],
                },
              },
            },
            required: ["reply", "diagnosis", "nextBestAction", "suggestedActions"],
          },
        },
      });

      res.json(parseJsonSafe(response.text, { reply: "Let's inspect your roadmap and skill gaps.", diagnosis: "", nextBestAction: "", suggestedActions: [] }));
    } catch (err) {
      handleGeminiError(res, err);
    }
  });

  // Vite dev middleware or static dist
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, "dist");
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get("*", (_req, res) => {
        res.sendFile(path.join(distPath, "index.html"));
      });
    }
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`CareerOS server running at http://localhost:${PORT}`);
  });
}

startServer();
