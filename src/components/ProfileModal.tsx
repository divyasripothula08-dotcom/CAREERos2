import { useState } from "react";
import { X } from "lucide-react";
import { useCareer } from "../context/CareerContext";
import { STUDENT_PERSONA_PRESETS } from "../data/seedData";
import { StudentProfile } from "../types/career";

interface ProfileModalProps {
  open: boolean;
  onClose: () => void;
}

export function ProfileModal({ open, onClose }: ProfileModalProps) {
  const { profile, updateProfile, setFullProfile, addSkill, resetWorkspace } = useCareer();
  const [name, setName] = useState(profile.name);
  const [university, setUniversity] = useState(profile.university);
  const [degree, setDegree] = useState(profile.degree);
  const [academicYear, setAcademicYear] = useState<StudentProfile["academicYear"]>(profile.academicYear);
  const [careerGoal, setCareerGoal] = useState(profile.careerGoal);
  const [weeklyStudyHours, setWeeklyStudyHours] = useState(profile.weeklyStudyHours);
  const [interestsInput, setInterestsInput] = useState(profile.interests.join(", "));
  const [weaknessesInput, setWeaknessesInput] = useState(profile.weaknesses.join(", "));
  const [newSkill, setNewSkill] = useState("");

  if (!open) return null;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateProfile({
      name: name.trim() || profile.name,
      university: university.trim() || profile.university,
      degree: degree.trim() || profile.degree,
      academicYear,
      careerGoal: careerGoal.trim() || profile.careerGoal,
      weeklyStudyHours: Number(weeklyStudyHours) || 10,
      interests: interestsInput
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
      weaknesses: weaknessesInput
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
    });
    onClose();
  };

  const applyPreset = (presetProfile: StudentProfile) => {
    setFullProfile(presetProfile);
    setName(presetProfile.name);
    setUniversity(presetProfile.university);
    setDegree(presetProfile.degree);
    setAcademicYear(presetProfile.academicYear);
    setCareerGoal(presetProfile.careerGoal);
    setWeeklyStudyHours(presetProfile.weeklyStudyHours);
    setInterestsInput(presetProfile.interests.join(", "));
    setWeaknessesInput(presetProfile.weaknesses.join(", "));
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
      <div className="bg-white border border-slate-200 rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Student Profile & Context</h2>
            <p className="text-xs text-slate-500">All 8 CareerOS modules adapt automatically to these settings.</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* Quick Student Persona Switcher */}
          <div className="space-y-2">
            <p className="text-xs font-medium text-slate-700">Switch Sample Student Persona</p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {STUDENT_PERSONA_PRESETS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => applyPreset(preset.profile)}
                  className="text-left p-3 border border-slate-200 rounded-lg hover:border-blue-400 hover:bg-blue-50/40 transition-colors"
                >
                  <p className="text-xs font-semibold text-slate-900">{preset.label}</p>
                  <p className="mt-1 text-xs text-slate-500 leading-snug">{preset.description}</p>
                </button>
              ))}
            </div>
          </div>

          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="block space-y-1">
                <span className="text-xs font-medium text-slate-700">Full Name</span>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-medium text-slate-700">Academic Stage</span>
                <select
                  value={academicYear}
                  onChange={(e) => setAcademicYear(e.target.value as StudentProfile["academicYear"])}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                >
                  <option value="1st Year">1st Year</option>
                  <option value="2nd Year">2nd Year</option>
                  <option value="3rd Year">3rd Year</option>
                  <option value="4th Year">4th Year</option>
                  <option value="Fresh Graduate">Fresh Graduate</option>
                  <option value="Career Switcher">Career Switcher</option>
                </select>
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="block space-y-1">
                <span className="text-xs font-medium text-slate-700">University / College</span>
                <input
                  type="text"
                  value={university}
                  onChange={(e) => setUniversity(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-medium text-slate-700">Degree / Major</span>
                <input
                  type="text"
                  value={degree}
                  onChange={(e) => setDegree(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="block space-y-1">
                <span className="text-xs font-medium text-slate-700">Target Career Goal</span>
                <input
                  type="text"
                  value={careerGoal}
                  onChange={(e) => setCareerGoal(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-medium text-slate-700">Weekly Study Commitment (hrs)</span>
                <input
                  type="number"
                  min={2}
                  max={60}
                  value={weeklyStudyHours}
                  onChange={(e) => setWeeklyStudyHours(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </label>
            </div>

            <label className="block space-y-1">
              <span className="text-xs font-medium text-slate-700">Interests (comma separated)</span>
              <input
                type="text"
                value={interestsInput}
                onChange={(e) => setInterestsInput(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </label>

            <label className="block space-y-1">
              <span className="text-xs font-medium text-slate-700">Weaknesses / Focus Gaps (comma separated)</span>
              <input
                type="text"
                value={weaknessesInput}
                onChange={(e) => setWeaknessesInput(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </label>

            <div className="space-y-2 pt-2 border-t border-slate-200">
              <span className="text-xs font-medium text-slate-700">Quick-Add Skill to Profile</span>
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="e.g., Python, Docker, Figma"
                  value={newSkill}
                  onChange={(e) => setNewSkill(e.target.value)}
                  className="flex-1 px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (newSkill.trim()) {
                      addSkill(newSkill, 45);
                      setNewSkill("");
                    }
                  }}
                  className="px-4 py-2 text-xs font-medium bg-slate-900 text-white rounded-lg hover:bg-slate-800 whitespace-nowrap shrink-0"
                >
                  Add Skill
                </button>
              </div>
              <p className="text-xs text-slate-500">
                Current skills: {profile.skills.map((s) => `${s.name} (${s.level}%)`).join(" · ")}
              </p>
            </div>

            <div className="pt-4 border-t border-slate-200 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => {
                  resetWorkspace();
                  onClose();
                }}
                className="px-3 py-2 text-xs font-medium text-red-700 hover:bg-red-50 rounded-lg"
              >
                Reset Demo Data
              </button>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 text-sm font-medium border border-slate-200 text-slate-700 rounded-lg hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-sm font-medium bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                >
                  Save Profile
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
