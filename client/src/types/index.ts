export type UserRole = 'student' | 'recruiter' | 'admin';

export interface UserProfile {
  id: string;
  role: UserRole;
  full_name: string;
  email: string;
  avatar_url?: string | null;
  phone?: string | null;
  bio?: string | null;
  college?: string | null;
  department?: string | null;
  graduation_year?: number | null;
  cgpa?: number | null;
  target_roles: string[];
  skills: string[];
  skill_proficiencies: Record<string, number>;
  career_goals?: string | null;
  leetcode_username?: string | null;
  github_username?: string | null;
  linkedin_url?: string | null;
  portfolio_url?: string | null;
  resume_summary?: Record<string, any> | null;
  company_name?: string | null;
  designation?: string | null;
  company_website?: string | null;
  profile_completeness: number;
  created_at?: string;
  updated_at?: string;
}

export interface LeetCodeStats {
  isLive?: boolean;
  username: string;
  realName?: string;
  avatar?: string | null;
  totalSolved: number;
  easySolved: number;
  mediumSolved: number;
  hardSolved: number;
  streak: number;
  totalActiveDays?: number;
  contestRating: number;
  globalRank: number;
  contestsAttended: number;
  topPercentage?: number | null;
  languages: Array<{ languageName: string; problemsSolved: number }>;
  topicStats: Array<{ tagName: string; problemsSolved: number }>;
  badges: Array<{ id: string; displayName: string; icon?: string }>;
  recentSubmissions: Array<{ id: string; title: string; titleSlug: string; lang: string; timestamp: number }>;
  submissionCalendar: Record<string, number>;
  updatedAt?: string;
}

export interface ResumeAnalysis {
  id?: string;
  fileName: string;
  targetRole?: string;
  atsScore: number;
  scoreExplanation: string;
  parsedData: {
    contact: { name: string; email: string; phone: string; linkedin: string; github: string };
    education: string[];
    experience: string[];
    projects: string[];
    technicalSkills: string[];
    softSkills: string[];
    certifications: string[];
    wordCount?: number;
  };
  sectionScores: {
    contact: number;
    skills: number;
    impact: number;
    roleAlignment: number;
  };
  missingKeywords: string[];
  weakBullets: string[];
  recommendations: Array<{ category: string; priority: 'high' | 'medium' | 'low'; suggestion: string }>;
  extractedTextPreview?: string;
  created_at?: string;
}

export interface ResumeDraftData {
  contact: {
    fullName: string;
    email: string;
    phone: string;
    location: string;
    linkedin: string;
    github: string;
    portfolio: string;
  };
  summary: string;
  education: Array<{ id: string; school: string; degree: string; year: string; gpa: string }>;
  experience: Array<{ id: string; company: string; role: string; duration: string; bullets: string }>;
  projects: Array<{ id: string; name: string; tech: string; link: string; bullets: string }>;
  skills: string[];
  certifications: string[];
  achievements: string[];
}

export interface SkillGapResult {
  id?: string;
  targetRole: string;
  roleSummary?: string;
  readinessScore: number;
  roleMatchPct: number;
  currentSkills: string[];
  missingSkills: string[];
  gaps: Array<{
    skill: string;
    severity: 'critical' | 'high' | 'medium';
    priority: number;
    currentLevel: number;
    targetLevel: number;
    estimatedHours: number;
    recommendation: string;
  }>;
  radarData: Array<{ subject: string; current: number; target: number }>;
  projectRecommendations: Array<{ title: string; difficulty: string; skills: string[]; impact: string }>;
  marketTrends: Array<{ trend: string; delta: string; note: string }>;
  recruiterSummary: string;
  advancedInsights: {
    careerTwin: { currentTrajectory: string; alternatePath: string; projectedSalaryBand: string };
    employabilityHeatmap: Array<{ area: string; score: number }>;
    burnoutSignal: { status: string; recommendedWeeklyHours: number; tip: string };
    aiMentorTip: string;
  };
  isFallback?: boolean;
  created_at?: string;
}

export interface RoadmapMilestone {
  id: string;
  timeline: string;
  title: string;
  area: string;
  estimatedHours: number;
  skills: string[];
  outcome: string;
  resources: Array<{ title: string; type: string }>;
  projects: string[];
  tasks: Array<{ id: string; title: string; hours: number }>;
}

export interface InterviewReport {
  overallScore: number;
  scores: {
    technical: number;
    communication: number;
    confidence: number;
    problemSolving: number;
    recruiterImpression: number;
    placementReadiness: number;
  };
  strengths: string[];
  weaknesses: string[];
  detailedFeedback: string;
  improvementRoadmap: string[];
  recruiterVerdict: string;
  isFallback?: boolean;
}

export interface MockInterviewSession {
  id: string;
  user_id: string;
  interview_type: string;
  company_mode: string;
  company_name?: string | null;
  target_role: string;
  difficulty: string;
  duration_minutes: number;
  technologies: string[];
  status: 'in_progress' | 'paused' | 'completed';
  overall_score?: number | null;
  report?: InterviewReport | null;
  created_at: string;
  completed_at?: string | null;
}

export interface JobPosting {
  id: string;
  recruiter_id: string;
  title: string;
  company: string;
  location: string;
  work_type: string;
  job_type: string;
  experience_level: string;
  compensation?: string | null;
  description: string;
  responsibilities: string[];
  requirements: string[];
  skills: string[];
  eligibility?: string | null;
  deadline?: string | null;
  apply_url?: string | null;
  status: 'draft' | 'published' | 'closed';
  created_at: string;
  isDemo?: boolean;
}

export interface CompanyTrackerItem {
  id: string;
  user_id?: string;
  company_name: string;
  role: string;
  status: 'interested' | 'applied' | 'assessment' | 'interview' | 'offer' | 'rejected';
  application_date?: string | null;
  deadline?: string | null;
  next_action?: string | null;
  notes?: string | null;
  url?: string | null;
  created_at?: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  type: 'info' | 'success' | 'warning' | 'job' | 'interview';
  read: boolean;
  link?: string | null;
  created_at: string;
}
