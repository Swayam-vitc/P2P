import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Flame,
  Trophy,
  Code2,
  Globe,
  Award,
  RefreshCw,
  ExternalLink,
  FileSearch,
  Map,
  Mic,
  Building2,
  Target,
  ArrowRight,
  Clock,
} from 'lucide-react';
import {
  ResponsiveContainer,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  Radar,
  Tooltip,
} from 'recharts';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import { apiGet } from '@/lib/api';
import type { CompanyTrackerItem, LeetCodeStats, MockInterviewSession, ResumeAnalysis, SkillGapResult } from '@/types';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  SectionHeader,
  SkeletonCard,
  StatCard,
} from '@/components/ui/Primitives';
import {
  BadgesAndAchievementsCard,
  ContributionHeatmap,
  WhatToSolveNextCard,
} from '@/components/leetcode/LeetCodeWidgets';

export function StudentDashboard() {
  const { profile, user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [refreshingLc, setRefreshingLc] = useState(false);
  const [lc, setLc] = useState<LeetCodeStats | null>(null);
  const [lcError, setLcError] = useState<string | null>(null);

  const [latestGap, setLatestGap] = useState<SkillGapResult | null>(null);
  const [latestResume, setLatestResume] = useState<ResumeAnalysis | null>(null);
  const [roadmapProgress, setRoadmapProgress] = useState<number>(0);
  const [recentInterview, setRecentInterview] = useState<MockInterviewSession | null>(null);
  const [recentCompanies, setRecentCompanies] = useState<CompanyTrackerItem[]>([]);

  const fetchLeetCode = async (username: string) => {
    setRefreshingLc(true);
    setLcError(null);
    try {
      const live = await apiGet<LeetCodeStats>(`/api/leetcode/${encodeURIComponent(username)}`);
      setLc(live);
    } catch (err: any) {
      setLcError(err.message || 'Could not reach LeetCode GraphQL');
    } finally {
      setRefreshingLc(false);
    }
  };

  useEffect(() => {
    let active = true;
    async function loadDashboard() {
      if (!user) {
        setLoading(false);
        return;
      }
      setLoading(true);
      try {
        const [gapRes, resumeRes, roadmapRes, interviewRes, trackerRes] = await Promise.all([
          supabase.from('skill_gap_analyses').select('*').eq('user_id', user.id).order('created_at', { ascending: false }).limit(1).maybeSingle(),
          supabase.from('resumes').select('*').eq('user_id', user.id).order('created_at', { ascending: false }).limit(1).maybeSingle(),
          supabase.from('roadmaps').select('progress_pct').eq('user_id', user.id).order('updated_at', { ascending: false }).limit(1).maybeSingle(),
          supabase.from('mock_interviews').select('*').eq('user_id', user.id).order('created_at', { ascending: false }).limit(1).maybeSingle(),
          supabase.from('company_tracker').select('*').eq('user_id', user.id).order('created_at', { ascending: false }).limit(3),
        ]);

        if (!active) return;

        if (gapRes.data) {
          setLatestGap({
            targetRole: gapRes.data.target_role,
            readinessScore: gapRes.data.readiness_score,
            roleMatchPct: gapRes.data.role_match_pct,
            currentSkills: gapRes.data.current_skills || [],
            missingSkills: gapRes.data.missing_skills || [],
            gaps: gapRes.data.gaps || [],
            radarData: gapRes.data.radar_data || [],
            projectRecommendations: gapRes.data.project_recommendations || [],
            marketTrends: gapRes.data.market_trends || [],
            recruiterSummary: gapRes.data.recruiter_summary || '',
            advancedInsights: gapRes.data.advanced_insights || {},
          });
        }
        if (resumeRes.data) {
          setLatestResume({
            fileName: resumeRes.data.file_name,
            atsScore: resumeRes.data.ats_score,
            scoreExplanation: '',
            parsedData: resumeRes.data.parsed_data,
            sectionScores: resumeRes.data.section_scores,
            missingKeywords: resumeRes.data.missing_keywords || [],
            weakBullets: [],
            recommendations: resumeRes.data.recommendations || [],
          });
        }
        if (roadmapRes.data) setRoadmapProgress(roadmapRes.data.progress_pct || 0);
        if (interviewRes.data) setRecentInterview(interviewRes.data as MockInterviewSession);
        if (trackerRes.data) setRecentCompanies(trackerRes.data as CompanyTrackerItem[]);

        if (profile?.leetcode_username) {
          await fetchLeetCode(profile.leetcode_username);
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    loadDashboard();
    return () => {
      active = false;
    };
  }, [user, profile?.leetcode_username]);

  const firstName = (profile?.full_name || 'Student').split(' ')[0];

  if (loading) {
    return (
      <div className="space-y-6">
        <SkeletonCard lines={2} />
        <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-4">
          <SkeletonCard lines={2} />
          <SkeletonCard lines={2} />
          <SkeletonCard lines={2} />
          <SkeletonCard lines={2} />
          <SkeletonCard lines={2} />
        </div>
      </div>
    );
  }

  const totalSolved = lc?.totalSolved || 0;
  const easyPct = totalSolved ? Math.round((lc!.easySolved / totalSolved) * 100) : 0;
  const medPct = totalSolved ? Math.round((lc!.mediumSolved / totalSolved) * 100) : 0;
  const hardPct = totalSolved ? Math.round((lc!.hardSolved / totalSolved) * 100) : 0;

  const radarTopics = (lc?.topicStats || []).slice(0, 8).map((t) => ({
    topic: t.tagName,
    solved: t.problemsSolved,
  }));

  return (
    <div className="space-y-6">
      <SectionHeader
        eyebrow="DASHBOARD OVERVIEW"
        title={`Welcome back, ${firstName}`}
        description={
          lc
            ? `Showing live data for LeetCode: @${lc.username}`
            : 'Connect your LeetCode account in Coding Profiles to stream live problem-solving telemetry.'
        }
        actions={
          profile?.leetcode_username ? (
            <Button
              variant="secondary"
              size="sm"
              loading={refreshingLc}
              onClick={() => fetchLeetCode(profile.leetcode_username!)}
            >
              <RefreshCw className="h-4 w-4" /> Refresh LeetCode
            </Button>
          ) : (
            <Link to="/student/coding-profiles">
              <Button variant="primary" size="sm">
                <Code2 className="h-4 w-4" /> Connect LeetCode
              </Button>
            </Link>
          )
        }
      />

      {!lc ? (
        <EmptyState
          icon={<Code2 className="h-6 w-6" />}
          title={lcError ? 'LeetCode Data Unavailable' : 'No LeetCode Profile Connected'}
          description={
            lcError
              ? `${lcError}. Verify your username in Coding Profiles or try refreshing.`
              : 'Connect your LeetCode username to display live solved counts, contest ratings, topic radar, yearly contribution heatmap, and personalized problem recommendations.'
          }
          action={
            <Link to="/student/coding-profiles">
              <Button variant="primary" size="sm">Go to Coding Profiles</Button>
            </Link>
          }
        />
      ) : (
        <>
          {/* First Row: 5 LeetCode Metric Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            <StatCard
              label="LeetCode Solved"
              value={lc.totalSolved}
              subtext={`E: ${lc.easySolved}  M: ${lc.mediumSolved}  H: ${lc.hardSolved}`}
              icon={<Code2 className="h-5 w-5" />}
              tone="amber"
            />
            <StatCard
              label="Contest Rating"
              value={lc.contestRating || '—'}
              subtext={lc.badges[0]?.displayName || 'No badge yet'}
              icon={<Trophy className="h-5 w-5" />}
              tone="blue"
            />
            <StatCard
              label="Current Streak"
              value={`${lc.streak}d`}
              subtext={`${lc.totalActiveDays || 0} total active days`}
              icon={<Flame className="h-5 w-5" />}
              tone="green"
            />
            <StatCard
              label="Global Rank"
              value={lc.globalRank ? `#${lc.globalRank.toLocaleString()}` : '—'}
              subtext={lc.topPercentage ? `Top ${lc.topPercentage}%` : 'LeetCode Global'}
              icon={<Globe className="h-5 w-5" />}
              tone="amber"
            />
            <StatCard
              label="Contests Attended"
              value={lc.contestsAttended}
              subtext="Live LeetCode sync"
              icon={<Award className="h-5 w-5" />}
              tone="blue"
            />
          </div>

          {/* Second Row: Topic Radar + Difficulty Breakdown */}
          <div className="grid lg:grid-cols-2 gap-6">
            <Card className="space-y-2">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-display text-lg font-bold text-text-primary">Topic Radar</h2>
                  <p className="text-xs text-text-muted">
                    {radarTopics.length >= 3
                      ? `Live topic distribution across top ${radarTopics.length} DSA tags`
                      : 'Partial topic data — solve more tagged problems for a fuller radar'}
                  </p>
                </div>
                <Badge variant="amber">LeetCode Live</Badge>
              </div>
              <div className="h-64">
                {radarTopics.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <RadarChart data={radarTopics}>
                      <PolarGrid stroke="rgba(148,163,184,0.2)" />
                      <PolarAngleAxis dataKey="topic" tick={{ fill: '#94a3b8', fontSize: 11 }} />
                      <Radar name="Solved" dataKey="solved" stroke="#f59e0b" fill="#f59e0b" fillOpacity={0.32} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#16161c',
                          borderColor: 'rgba(255,255,255,0.1)',
                          borderRadius: '12px',
                          fontSize: '12px',
                        }}
                      />
                    </RadarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-full flex items-center justify-center text-xs text-text-muted">
                    No topic tag counts returned by LeetCode yet.
                  </div>
                )}
              </div>
            </Card>

            <Card className="flex flex-col justify-between space-y-5">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="font-display text-lg font-bold text-text-primary">Difficulty Breakdown</h2>
                    <p className="text-xs text-text-muted">{lc.totalSolved} total solved problems</p>
                  </div>
                  <a
                    href={`https://leetcode.com/u/${lc.username}/`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-amber-500 hover:underline"
                  >
                    View on LeetCode <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>

                {/* Separate Easy, Medium, Hard bars */}
                <div className="space-y-3.5">
                  <div className="space-y-1.5">
                    <div className="flex justify-between text-xs font-semibold">
                      <span className="text-emerald-500">Easy</span>
                      <span className="text-text-primary">{lc.easySolved} / {lc.totalSolved} ({easyPct}%)</span>
                    </div>
                    <div className="h-2.5 rounded-full bg-bg-subtle overflow-hidden">
                      <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${easyPct}%` }} />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex justify-between text-xs font-semibold">
                      <span className="text-amber-500">Medium</span>
                      <span className="text-text-primary">{lc.mediumSolved} / {lc.totalSolved} ({medPct}%)</span>
                    </div>
                    <div className="h-2.5 rounded-full bg-bg-subtle overflow-hidden">
                      <div className="h-full bg-amber-500 rounded-full" style={{ width: `${medPct}%` }} />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex justify-between text-xs font-semibold">
                      <span className="text-rose-500">Hard</span>
                      <span className="text-text-primary">{lc.hardSolved} / {lc.totalSolved} ({hardPct}%)</span>
                    </div>
                    <div className="h-2.5 rounded-full bg-bg-subtle overflow-hidden">
                      <div className="h-full bg-rose-500 rounded-full" style={{ width: `${hardPct}%` }} />
                    </div>
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-border-subtle">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-text-muted mb-2">
                  Languages Used
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {lc.languages.length > 0 ? (
                    lc.languages.map((lang) => (
                      <Badge key={lang.languageName} variant="neutral">
                        {lang.languageName} <span className="text-amber-500 font-bold">{lang.problemsSolved}</span>
                      </Badge>
                    ))
                  ) : (
                    <span className="text-xs text-text-muted">No language breakdown available</span>
                  )}
                </div>
              </div>
            </Card>
          </div>

          {/* Traditional LeetCode-Style Yearly Heatmap */}
          <ContributionHeatmap
            calendar={lc.submissionCalendar}
            streak={lc.streak}
            totalActiveDays={lc.totalActiveDays}
          />

          {/* Badges & Achievements + Recent Submissions */}
          <div className="grid lg:grid-cols-2 gap-6">
            <BadgesAndAchievementsCard lc={lc} />

            <Card className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-base font-bold text-text-primary flex items-center gap-2">
                  <Clock className="h-4 w-4 text-amber-500" /> Recent Submissions
                </h3>
                <Link to="/student/coding-profiles" className="text-xs text-amber-500 hover:underline">
                  Full Telemetry
                </Link>
              </div>
              {lc.recentSubmissions.length > 0 ? (
                <div className="space-y-2">
                  {lc.recentSubmissions.slice(0, 6).map((sub) => (
                    <a
                      key={sub.id}
                      href={`https://leetcode.com/problems/${sub.titleSlug}/`}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center justify-between gap-3 rounded-xl border border-border-subtle bg-bg-elevated px-3.5 py-2.5 text-xs hover:border-amber-500/40 transition-colors"
                    >
                      <div className="min-w-0">
                        <p className="font-semibold text-text-primary truncate">{sub.title}</p>
                        <p className="text-[11px] text-text-muted">
                          {new Date(sub.timestamp).toLocaleDateString()} • Accepted
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <Badge variant="blue">{sub.lang}</Badge>
                        <ExternalLink className="h-3.5 w-3.5 text-text-muted" />
                      </div>
                    </a>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-text-muted py-6 text-center">No recent accepted submissions returned.</p>
              )}
            </Card>
          </div>

          {/* What to Solve Next */}
          <WhatToSolveNextCard lc={lc} targetRole={profile?.target_roles?.[0] || 'Full Stack Developer'} />
        </>
      )}

      {/* Lower Placement-Focused Summary */}
      <div className="pt-2 space-y-3">
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-text-muted">
          Placement Readiness &amp; Career Progress
        </p>
        <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-4">
          <Card className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-text-muted">Roadmap</span>
              <Map className="h-4 w-4 text-amber-500" />
            </div>
            <p className="font-display text-xl font-bold text-text-primary">{roadmapProgress}%</p>
            <Link to="/student/roadmap" className="text-xs text-amber-500 inline-flex items-center gap-1 hover:underline">
              Continue <ArrowRight className="h-3 w-3" />
            </Link>
          </Card>

          <Card className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-text-muted">Skill Gaps</span>
              <Target className="h-4 w-4 text-rose-400" />
            </div>
            <p className="font-display text-xl font-bold text-text-primary">
              {latestGap ? `${latestGap.missingSkills.length} gaps` : 'Not scanned'}
            </p>
            <Link to="/student/skill-gap" className="text-xs text-amber-500 inline-flex items-center gap-1 hover:underline">
              View Analysis <ArrowRight className="h-3 w-3" />
            </Link>
          </Card>

          <Card className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-text-muted">Resume ATS</span>
              <FileSearch className="h-4 w-4 text-emerald-500" />
            </div>
            <p className="font-display text-xl font-bold text-text-primary">
              {latestResume ? `${latestResume.atsScore}/100` : 'No scan'}
            </p>
            <Link to="/student/resume-analyzer" className="text-xs text-amber-500 inline-flex items-center gap-1 hover:underline">
              {latestResume ? 'Re-scan' : 'Upload Resume'} <ArrowRight className="h-3 w-3" />
            </Link>
          </Card>

          <Card className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-text-muted">Mock Interview</span>
              <Mic className="h-4 w-4 text-sky-400" />
            </div>
            <p className="font-display text-xl font-bold text-text-primary">
              {recentInterview?.overall_score ? `${recentInterview.overall_score}/100` : 'Ready'}
            </p>
            <Link to="/student/mock-interviews" className="text-xs text-amber-500 inline-flex items-center gap-1 hover:underline">
              Practice Round <ArrowRight className="h-3 w-3" />
            </Link>
          </Card>

          <Card className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-text-muted">Applications</span>
              <Building2 className="h-4 w-4 text-amber-500" />
            </div>
            <p className="font-display text-xl font-bold text-text-primary">{recentCompanies.length} tracked</p>
            <Link to="/student/company-tracker" className="text-xs text-amber-500 inline-flex items-center gap-1 hover:underline">
              Open Tracker <ArrowRight className="h-3 w-3" />
            </Link>
          </Card>
        </div>
      </div>
    </div>
  );
}
