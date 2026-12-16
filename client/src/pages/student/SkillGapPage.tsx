import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  RefreshCw,
  Map,
  ChevronDown,
  ChevronUp,
  FileSearch,
  User,
  Code2,
  AlertCircle,
  CheckCircle2,
  XCircle,
} from 'lucide-react';
import {
  ResponsiveContainer,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  Radar,
  Tooltip,
  Legend,
} from 'recharts';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { supabase } from '@/lib/supabase';
import { apiGet, apiPost } from '@/lib/api';
import type { LeetCodeStats, SkillGapResult } from '@/types';
import { Badge, Button, Card, ReadinessRing, SectionHeader, SkeletonCard } from '@/components/ui/Primitives';

const TARGET_ROLES = [
  'Full Stack Developer',
  'Frontend Developer',
  'Backend Developer',
  'Software Engineer',
  'Data Analyst',
  'Data Scientist',
  'DevOps Engineer',
  'Cloud Engineer',
  'UI/UX Designer',
  'Cybersecurity Analyst',
  'Mobile Developer',
];

export function SkillGapPage() {
  const { user, profile } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [targetRole, setTargetRole] = useState(profile?.target_roles?.[0] || 'Full Stack Developer');
  const [severityFilter, setSeverityFilter] = useState<'all' | 'critical' | 'high' | 'medium'>('all');
  const [expandedGap, setExpandedGap] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [analysis, setAnalysis] = useState<(SkillGapResult & { readinessLevel?: string; sourcesUsed?: string[]; scoreBreakdown?: Record<string, number>; isEmptyState?: boolean }) | null>(null);

  const runAnalysis = async (roleToAnalyze: string, saveToDb = true) => {
    setGenerating(true);
    try {
      const resumeSkills: string[] = profile?.resume_summary?.parsedData?.technicalSkills || [];
      const explicitSkills: string[] = profile?.skills || [];
      const hasResume = Boolean(profile?.resume_summary?.parsedData);

      let lcLanguages: string[] = [];
      let lcSolved = 0;
      if (profile?.leetcode_username) {
        try {
          const lc = await apiGet<LeetCodeStats>(`/api/leetcode/${encodeURIComponent(profile.leetcode_username)}`);
          lcSolved = lc.totalSolved || 0;
          lcLanguages = (lc.languages || []).map((l) => l.languageName);
        } catch {
          // ignore if LeetCode unreachable
        }
      }

      const res = await apiPost<any>('/api/careers/skill-gap', {
        targetRole: roleToAnalyze,
        currentSkills: explicitSkills,
        resumeSkills,
        leetcodeLanguages: lcLanguages,
        hasResume,
        hasProjects: Boolean(profile?.portfolio_url || profile?.github_username),
        profileCompleteness: profile?.profile_completeness || 0,
        leetcodeSolved: lcSolved,
      });

      setAnalysis(res);

      if (saveToDb && user && !res.isEmptyState) {
        await supabase.from('skill_gap_analyses').insert({
          user_id: user.id,
          target_role: res.targetRole,
          readiness_score: res.readinessScore,
          role_match_pct: res.roleMatchPct,
          current_skills: res.currentSkills,
          missing_skills: res.missingSkills,
          gaps: res.gaps,
          radar_data: res.radarData,
          project_recommendations: res.projectRecommendations,
          market_trends: res.marketTrends,
          recruiter_summary: res.recruiterSummary,
          advanced_insights: {
            ...res.advancedInsights,
            readinessLevel: res.readinessLevel,
            sourcesUsed: res.sourcesUsed,
            scoreBreakdown: res.scoreBreakdown,
          },
        });
      }
      if (saveToDb && !res.isEmptyState) toast(`Skill gap analysis updated for ${res.targetRole}`, 'success');
    } catch (err: any) {
      toast(err.message || 'Could not reach Career API', 'error');
    } finally {
      setGenerating(false);
      setLoading(false);
    }
  };

  useEffect(() => {
    runAnalysis(targetRole, false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, profile?.skills?.length, profile?.resume_summary, profile?.leetcode_username]);

  const handleGenerateRoadmap = async () => {
    if (!analysis || analysis.isEmptyState) {
      toast('Upload a resume or add skills first so we can personalize your roadmap.', 'warning');
      return;
    }
    try {
      const rm = await apiPost<{ milestones: any[]; targetRole: string }>('/api/careers/roadmap', {
        targetRole: analysis.targetRole,
        missingSkills: analysis.missingSkills,
        currentSkills: analysis.currentSkills,
      });
      if (user) {
        await supabase.from('roadmaps').insert({
          user_id: user.id,
          target_role: rm.targetRole,
          milestones: rm.milestones,
          completed_tasks: [],
          progress_pct: 0,
        });
      }
      toast('Personalized roadmap generated from your skill gaps!', 'success');
      navigate('/student/roadmap');
    } catch (err: any) {
      toast(err.message || 'Failed to generate roadmap', 'error');
    }
  };

  if (loading && !analysis) {
    return (
      <div className="space-y-6">
        <SkeletonCard lines={2} />
        <div className="grid sm:grid-cols-4 gap-4">
          <SkeletonCard lines={2} />
          <SkeletonCard lines={2} />
          <SkeletonCard lines={2} />
          <SkeletonCard lines={2} />
        </div>
      </div>
    );
  }

  const isEmpty = Boolean(analysis?.isEmptyState);
  const filteredGaps = (analysis?.gaps || []).filter((g) => severityFilter === 'all' || g.severity === severityFilter);

  return (
    <div className="space-y-6">
      <SectionHeader
        eyebrow="AI-POWERED INTELLIGENCE"
        title="Skill Gap Analysis"
        description={`Your verified skills benchmarked against ${targetRole} role requirements.`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={targetRole}
              onChange={(e) => {
                setTargetRole(e.target.value);
                runAnalysis(e.target.value, true);
              }}
              className="rounded-xl border border-border-strong bg-bg-elevated px-3.5 py-2 text-sm font-medium text-text-primary focus:border-amber-500 focus:outline-none"
            >
              {TARGET_ROLES.map((r) => (
                <option key={r} value={r}>{r}</option>
              ))}
            </select>
            <Button variant="primary" size="sm" onClick={handleGenerateRoadmap} disabled={isEmpty}>
              <Map className="h-4 w-4" /> Generate Roadmap
            </Button>
            <Button variant="secondary" size="sm" loading={generating} onClick={() => runAnalysis(targetRole, true)}>
              <RefreshCw className="h-4 w-4" /> Regenerate
            </Button>
          </div>
        }
      />

      {analysis && (
        <>
          {/* First Content Area: Asymmetric 2-Column Layout matching Screenshots 5 & 6 */}
          <div className="grid lg:grid-cols-12 gap-4 items-stretch">
            {/* Left: Large Industry Readiness Score Card */}
            <Card glow className="lg:col-span-4 flex flex-col items-center justify-center text-center py-7">
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-amber-500 mb-4">
                INDUSTRY READINESS SCORE
              </p>
              <ReadinessRing score={analysis.readinessScore} size={156} label="out of 100" />
              <span
                className={`mt-5 inline-flex items-center rounded-full border px-4 py-1 text-xs font-semibold ${
                  analysis.readinessScore >= 65
                    ? 'border-emerald-500/35 bg-emerald-500/12 text-emerald-400'
                    : analysis.readinessScore >= 35
                    ? 'border-amber-500/35 bg-amber-500/12 text-amber-400'
                    : 'border-rose-500/35 bg-rose-500/12 text-rose-400'
                }`}
              >
                {analysis.readinessLevel || 'Beginner'}
              </span>
            </Card>

            {/* Right: Top (Role Match + Skills Overview) & Bottom (Target Role) */}
            <div className="lg:col-span-8 flex flex-col gap-4">
              <div className="grid sm:grid-cols-2 gap-4 flex-1">
                {/* Role Match */}
                <Card className="flex flex-col justify-between space-y-3">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-text-muted">Role Match</p>
                    <p
                      className={`font-display text-3xl font-extrabold mt-1 ${
                        analysis.roleMatchPct >= 70
                          ? 'text-emerald-500'
                          : analysis.roleMatchPct >= 40
                          ? 'text-amber-500'
                          : 'text-rose-500'
                      }`}
                    >
                      {analysis.roleMatchPct}%
                    </p>
                  </div>
                  <div className="space-y-1.5">
                    <div className="h-2 rounded-full bg-bg-subtle overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          analysis.roleMatchPct >= 70 ? 'bg-emerald-500' : analysis.roleMatchPct >= 40 ? 'bg-amber-500' : 'bg-rose-500'
                        }`}
                        style={{ width: `${analysis.roleMatchPct}%` }}
                      />
                    </div>
                    <p className="text-xs text-text-muted">
                      Match against {analysis.targetRole} requirements
                    </p>
                  </div>
                </Card>

                {/* Skills Overview */}
                <Card className="flex flex-col justify-between space-y-3">
                  <p className="text-xs font-semibold uppercase tracking-wider text-text-muted">Skills Overview</p>
                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <p className="font-display text-2xl font-extrabold text-emerald-500">{analysis.currentSkills.length}</p>
                      <p className="text-xs text-text-muted">Current</p>
                    </div>
                    <div>
                      <p className="font-display text-2xl font-extrabold text-rose-500">{analysis.missingSkills.length}</p>
                      <p className="text-xs text-text-muted">Missing</p>
                    </div>
                    <div>
                      <p className="font-display text-2xl font-extrabold text-text-primary">{analysis.gaps.length}</p>
                      <p className="text-xs text-text-muted">Gaps Found</p>
                    </div>
                  </div>
                </Card>
              </div>

              {/* Target Role */}
              <Card className="space-y-1.5">
                <p className="text-xs font-semibold uppercase tracking-wider text-amber-500">Target Role</p>
                <h2 className="font-display text-lg font-bold text-text-primary">{analysis.targetRole}</h2>
                <p className="text-xs text-text-secondary">
                  {analysis.sourcesUsed?.length
                    ? `Analysis generated from ${analysis.sourcesUsed.join(', ')}. ${analysis.roleSummary}`
                    : `Upload a resume or add profile skills to benchmark against ${analysis.targetRole}.`}
                </p>
              </Card>
            </div>
          </div>

          {/* Genuine Zero Empty State Banner */}
          {isEmpty ? (
            <Card glow className="py-10 px-6 text-center space-y-4">
              <AlertCircle className="h-10 w-10 text-amber-500 mx-auto" />
              <h2 className="font-display text-xl font-bold text-text-primary">
                No skills detected. Upload a resume or complete your profile to get started.
              </h2>
              <p className="text-sm text-text-secondary max-w-lg mx-auto">
                RozgaarHub never invents fake readiness scores. Add your resume, profile skills, or LeetCode handle so we can benchmark your real competencies.
              </p>
              <div className="flex flex-wrap justify-center gap-3 pt-2">
                <Link to="/student/resume-analyzer">
                  <Button variant="primary" size="sm"><FileSearch className="h-4 w-4" /> Upload Resume</Button>
                </Link>
                <Link to="/student/profile">
                  <Button variant="secondary" size="sm"><User className="h-4 w-4" /> Complete Profile</Button>
                </Link>
                <Link to="/student/coding-profiles">
                  <Button variant="secondary" size="sm"><Code2 className="h-4 w-4" /> Connect LeetCode</Button>
                </Link>
              </div>
            </Card>
          ) : (
            <>
              {/* Your Skills vs Requirements */}
              <div className="space-y-3">
                <h2 className="font-display text-xl font-bold text-text-primary">Your Skills vs Requirements</h2>
                <div className="grid lg:grid-cols-2 gap-6">
                  <Card className="space-y-3 border-emerald-500/25">
                    <div className="flex items-center justify-between">
                      <h3 className="font-display text-base font-bold text-emerald-500 flex items-center gap-2">
                        <CheckCircle2 className="h-4 w-4" /> Skills You Have
                      </h3>
                      <Badge variant="green">{analysis.currentSkills.length}</Badge>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {analysis.currentSkills.length > 0 ? (
                        analysis.currentSkills.map((s) => (
                          <Badge key={s} variant="green">{s}</Badge>
                        ))
                      ) : (
                        <p className="text-xs text-text-muted">No matching skills verified for this role yet.</p>
                      )}
                    </div>
                  </Card>

                  <Card className="space-y-3 border-rose-500/25">
                    <div className="flex items-center justify-between">
                      <h3 className="font-display text-base font-bold text-rose-500 flex items-center gap-2">
                        <XCircle className="h-4 w-4" /> Skills You Need
                      </h3>
                      <Badge variant="red">{analysis.missingSkills.length}</Badge>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {analysis.missingSkills.map((s) => (
                        <Badge key={s} variant="red">{s}</Badge>
                      ))}
                    </div>
                  </Card>
                </div>
              </div>

              {/* Radar + Score Breakdown */}
              <div className="grid lg:grid-cols-2 gap-6">
                <Card>
                  <h2 className="font-display text-lg font-bold text-text-primary mb-2">Competency Radar</h2>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <RadarChart data={analysis.radarData}>
                        <PolarGrid stroke="rgba(148,163,184,0.2)" />
                        <PolarAngleAxis dataKey="subject" tick={{ fill: '#94a3b8', fontSize: 11 }} />
                        <Radar name="Verified" dataKey="current" stroke="#f59e0b" fill="#f59e0b" fillOpacity={0.35} />
                        <Radar name="Target" dataKey="target" stroke="#10b981" fill="#10b981" fillOpacity={0.12} />
                        <Legend wrapperStyle={{ fontSize: '12px' }} />
                        <Tooltip contentStyle={{ backgroundColor: '#16161c', borderRadius: '12px', fontSize: '12px' }} />
                      </RadarChart>
                    </ResponsiveContainer>
                  </div>
                </Card>

                <Card className="space-y-4">
                  <h2 className="font-display text-lg font-bold text-text-primary">Weighted Score Breakdown</h2>
                  <div className="space-y-3 text-xs">
                    {[
                      { label: 'Core Technical Coverage (45%)', val: analysis.scoreBreakdown?.coreSkills ?? 0, max: 45 },
                      { label: 'Projects & Portfolio Proof (20%)', val: analysis.scoreBreakdown?.projects ?? 0, max: 20 },
                      { label: 'Coding / DSA Evidence (15%)', val: analysis.scoreBreakdown?.codingDsa ?? 0, max: 15 },
                      { label: 'Tools & Deployment (10%)', val: analysis.scoreBreakdown?.tools ?? 0, max: 10 },
                      { label: 'Resume & Profile Completeness (10%)', val: analysis.scoreBreakdown?.completeness ?? 0, max: 10 },
                    ].map((row) => (
                      <div key={row.label} className="space-y-1">
                        <div className="flex justify-between font-semibold">
                          <span className="text-text-secondary">{row.label}</span>
                          <span className="text-amber-500">{row.val} / {row.max}</span>
                        </div>
                        <div className="h-2 rounded-full bg-bg-subtle overflow-hidden">
                          <div className="h-full bg-amber-500" style={{ width: `${Math.round((row.val / row.max) * 100)}%` }} />
                        </div>
                      </div>
                    ))}
                  </div>
                </Card>
              </div>

              {/* Prioritized Gap Detection */}
              <Card className="space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h2 className="font-display text-lg font-bold text-text-primary">Prioritized Skill Gaps</h2>
                    <p className="text-xs text-text-muted">Expand any gap for targeted remediation steps</p>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {(['all', 'critical', 'high', 'medium'] as const).map((sev) => (
                      <button
                        key={sev}
                        onClick={() => setSeverityFilter(sev)}
                        className={`rounded-lg px-3 py-1.5 text-xs font-semibold capitalize ${
                          severityFilter === sev ? 'bg-amber-500 text-zinc-950' : 'bg-bg-subtle text-text-secondary'
                        }`}
                      >
                        {sev}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2.5">
                  {filteredGaps.map((g) => {
                    const open = expandedGap === g.skill;
                    return (
                      <div key={g.skill} className="rounded-xl border border-border-subtle bg-bg-elevated overflow-hidden">
                        <button
                          type="button"
                          onClick={() => setExpandedGap(open ? null : g.skill)}
                          className="w-full flex items-center justify-between gap-4 px-4 py-3 text-left"
                        >
                          <div className="flex items-center gap-3">
                            <Badge variant={g.severity === 'critical' ? 'red' : g.severity === 'high' ? 'amber' : 'blue'}>
                              {g.severity}
                            </Badge>
                            <span className="font-semibold text-sm text-text-primary">{g.skill}</span>
                          </div>
                          <div className="flex items-center gap-3 text-xs text-text-muted">
                            <span>~{g.estimatedHours}h</span>
                            {open ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                          </div>
                        </button>
                        {open && (
                          <div className="px-4 pb-3 pt-2 border-t border-border-subtle text-xs text-text-secondary">
                            {g.recommendation}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </Card>
            </>
          )}
        </>
      )}
    </div>
  );
}
