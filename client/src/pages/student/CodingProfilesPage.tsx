import React, { useEffect, useState } from 'react';
import { Code2, Flame, Trophy, RefreshCw, Award, ExternalLink, Github, AlertCircle, Globe } from 'lucide-react';
import { ResponsiveContainer, RadarChart, PolarGrid, PolarAngleAxis, Radar, Tooltip } from 'recharts';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { supabase } from '@/lib/supabase';
import { apiGet } from '@/lib/api';
import type { LeetCodeStats } from '@/types';
import { Badge, Button, Card, EmptyState, SectionHeader, SkeletonCard, StatCard } from '@/components/ui/Primitives';
import {
  BadgesAndAchievementsCard,
  ContributionHeatmap,
  WhatToSolveNextCard,
} from '@/components/leetcode/LeetCodeWidgets';

export function CodingProfilesPage() {
  const { user, profile, updateProfile } = useAuth();
  const { toast } = useToast();

  const [username, setUsername] = useState(profile?.leetcode_username || '');
  const [lc, setLc] = useState<LeetCodeStats | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const fetchStats = async (uname: string, saveHandle = false) => {
    const clean = uname.trim();
    if (!clean) return;
    setLoading(true);
    setError('');
    try {
      const data = await apiGet<LeetCodeStats>(`/api/leetcode/${encodeURIComponent(clean)}`);
      setLc(data);
      if (saveHandle && user) {
        await updateProfile({ leetcode_username: clean });
        await supabase.from('leetcode_stats').upsert({
          user_id: user.id,
          username: data.username,
          real_name: data.realName,
          avatar: data.avatar,
          total_solved: data.totalSolved,
          easy_solved: data.easySolved,
          medium_solved: data.mediumSolved,
          hard_solved: data.hardSolved,
          streak: data.streak,
          contest_rating: data.contestRating,
          global_rank: data.globalRank,
          contests_attended: data.contestsAttended,
          languages: data.languages,
          topic_stats: data.topicStats,
          badges: data.badges,
          recent_submissions: data.recentSubmissions,
          submission_calendar: data.submissionCalendar,
          updated_at: new Date().toISOString(),
        });
        toast(`Synced LeetCode profile @${data.username}!`, 'success');
      }
    } catch (err: any) {
      setError(err.message || 'Could not fetch LeetCode profile');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (profile?.leetcode_username) {
      setUsername(profile.leetcode_username);
      fetchStats(profile.leetcode_username, false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile?.leetcode_username]);

  const handleConnect = (e: React.FormEvent) => {
    e.preventDefault();
    fetchStats(username, true);
  };

  const radarData = (lc?.topicStats || []).slice(0, 8).map((t) => ({
    topic: t.tagName,
    solved: t.problemsSolved,
  }));

  const sortedTopics = [...(lc?.topicStats || [])].sort((a, b) => b.problemsSolved - a.problemsSolved);
  const strongTopics = sortedTopics.slice(0, 2).map((t) => t.tagName);
  const weakTopics = [...sortedTopics].reverse().slice(0, 2).map((t) => t.tagName);

  const totalSolved = lc?.totalSolved || 0;
  const easyPct = totalSolved ? Math.round((lc!.easySolved / totalSolved) * 100) : 0;
  const medPct = totalSolved ? Math.round((lc!.mediumSolved / totalSolved) * 100) : 0;
  const hardPct = totalSolved ? Math.round((lc!.hardSolved / totalSolved) * 100) : 0;

  return (
    <div className="space-y-6">
      <SectionHeader
        eyebrow="CODING TELEMETRY"
        title="Coding Profiles"
        description="Detailed LeetCode intelligence: solved breakdown, yearly contribution heatmap, topic strength, badges, and next problem recommendations."
      />

      {/* Connected Profile Header & Handle Updater */}
      <Card>
        <form onSubmit={handleConnect} className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-end">
          {lc?.avatar && (
            <img src={lc.avatar} alt={lc.username} className="h-11 w-11 rounded-xl object-cover border border-border-subtle shrink-0" />
          )}
          <div className="flex-1">
            <label className="block text-xs font-medium text-text-secondary mb-1.5">LeetCode Username</label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Enter LeetCode username (e.g. tourist)"
              className="w-full rounded-xl border border-border-subtle bg-bg-primary px-3.5 py-2.5 text-sm text-text-primary focus:border-amber-500 focus:outline-none"
            />
          </div>
          <Button type="submit" variant="primary" loading={loading}>
            <RefreshCw className="h-4 w-4" /> Sync LeetCode
          </Button>
        </form>
        {error && (
          <div className="mt-3 flex items-center gap-2 text-xs text-rose-400">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}
      </Card>

      {loading && !lc ? (
        <SkeletonCard lines={4} />
      ) : !lc ? (
        <EmptyState
          icon={<Code2 className="h-6 w-6" />}
          title="Connect Your LeetCode Profile"
          description="Enter your LeetCode username above to unlock live solved counts, Easy/Medium/Hard breakdown, yearly heatmap, badges, and personalized next-problem recommendations."
        />
      ) : (
        <div className="space-y-6">
          {/* Top 5 Metrics */}
          <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-4">
            <StatCard label="Total Solved" value={lc.totalSolved} subtext={`E:${lc.easySolved} M:${lc.mediumSolved} H:${lc.hardSolved}`} icon={<Code2 className="h-5 w-5" />} tone="amber" />
            <StatCard label="Contest Rating" value={lc.contestRating || '—'} subtext={lc.badges[0]?.displayName || 'No badge yet'} icon={<Trophy className="h-5 w-5" />} tone="blue" />
            <StatCard label="Current Streak" value={`${lc.streak}d`} subtext={`${lc.totalActiveDays || 0} active days`} icon={<Flame className="h-5 w-5" />} tone="green" />
            <StatCard label="Global Rank" value={lc.globalRank ? `#${lc.globalRank.toLocaleString()}` : '—'} subtext={`@${lc.username}`} icon={<Globe className="h-5 w-5" />} tone="amber" />
            <StatCard label="Contests" value={lc.contestsAttended} subtext="Attended" icon={<Award className="h-5 w-5" />} tone="blue" />
          </div>

          {/* DSA Balance Guidance */}
          <Card glow className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-amber-500">DSA Balance Guidance</p>
              <p className="text-sm text-text-primary mt-0.5">
                {strongTopics.length > 0 && weakTopics.length > 0
                  ? `Your ${strongTopics.join(' & ')} practice is strong. Focus next on Medium ${weakTopics.join(' and ')} questions.`
                  : 'Keep building balanced practice across Medium Trees, Graphs, and Binary Search problems.'}
              </p>
            </div>
            <a href={`https://leetcode.com/u/${lc.username}/`} target="_blank" rel="noreferrer">
              <Button variant="secondary" size="sm">
                View on LeetCode <ExternalLink className="h-3.5 w-3.5" />
              </Button>
            </a>
          </Card>

          {/* Radar + Difficulty Breakdown + Languages */}
          <div className="grid lg:grid-cols-2 gap-6">
            <Card>
              <h2 className="font-display text-lg font-bold text-text-primary mb-2">Topic Mastery Radar</h2>
              <div className="h-64">
                {radarData.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <RadarChart data={radarData}>
                      <PolarGrid stroke="rgba(148,163,184,0.2)" />
                      <PolarAngleAxis dataKey="topic" tick={{ fill: '#94a3b8', fontSize: 11 }} />
                      <Radar name="Solved" dataKey="solved" stroke="#f59e0b" fill="#f59e0b" fillOpacity={0.35} />
                      <Tooltip contentStyle={{ backgroundColor: '#16161c', borderRadius: '12px', fontSize: '12px' }} />
                    </RadarChart>
                  </ResponsiveContainer>
                ) : (
                  <p className="text-xs text-text-muted pt-10 text-center">No topic breakdown returned yet.</p>
                )}
              </div>
            </Card>

            <Card className="space-y-4">
              <h2 className="font-display text-lg font-bold text-text-primary">Difficulty &amp; Languages</h2>
              <div className="space-y-3">
                <div className="space-y-1">
                  <div className="flex justify-between text-xs font-semibold">
                    <span className="text-emerald-500">Easy</span>
                    <span>{lc.easySolved} ({easyPct}%)</span>
                  </div>
                  <div className="h-2.5 rounded-full bg-bg-subtle overflow-hidden">
                    <div className="h-full bg-emerald-500" style={{ width: `${easyPct}%` }} />
                  </div>
                </div>
                <div className="space-y-1">
                  <div className="flex justify-between text-xs font-semibold">
                    <span className="text-amber-500">Medium</span>
                    <span>{lc.mediumSolved} ({medPct}%)</span>
                  </div>
                  <div className="h-2.5 rounded-full bg-bg-subtle overflow-hidden">
                    <div className="h-full bg-amber-500" style={{ width: `${medPct}%` }} />
                  </div>
                </div>
                <div className="space-y-1">
                  <div className="flex justify-between text-xs font-semibold">
                    <span className="text-rose-500">Hard</span>
                    <span>{lc.hardSolved} ({hardPct}%)</span>
                  </div>
                  <div className="h-2.5 rounded-full bg-bg-subtle overflow-hidden">
                    <div className="h-full bg-rose-500" style={{ width: `${hardPct}%` }} />
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-border-subtle">
                <p className="text-xs font-semibold uppercase tracking-wider text-text-muted mb-2">Languages Used</p>
                <div className="flex flex-wrap gap-2">
                  {lc.languages.map((l) => (
                    <Badge key={l.languageName} variant="blue">{l.languageName}: {l.problemsSolved}</Badge>
                  ))}
                </div>
              </div>
            </Card>
          </div>

          {/* Yearly Heatmap */}
          <ContributionHeatmap
            calendar={lc.submissionCalendar}
            streak={lc.streak}
            totalActiveDays={lc.totalActiveDays}
          />

          {/* Topic Strength Table + Badges */}
          <div className="grid lg:grid-cols-2 gap-6">
            <Card className="space-y-3">
              <h3 className="font-display text-base font-bold text-text-primary">Topic-Strength Table</h3>
              {sortedTopics.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b border-border-subtle text-text-muted text-left">
                        <th className="py-2 font-semibold">Topic</th>
                        <th className="py-2 font-semibold">Solved</th>
                        <th className="py-2 font-semibold">Level</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border-subtle">
                      {sortedTopics.slice(0, 8).map((t) => (
                        <tr key={t.tagName}>
                          <td className="py-2 font-medium text-text-primary">{t.tagName}</td>
                          <td className="py-2 text-text-secondary">{t.problemsSolved}</td>
                          <td className="py-2">
                            <Badge variant={t.problemsSolved >= 15 ? 'green' : t.problemsSolved >= 6 ? 'amber' : 'red'}>
                              {t.problemsSolved >= 15 ? 'Strong' : t.problemsSolved >= 6 ? 'Developing' : 'Needs Focus'}
                            </Badge>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="text-xs text-text-muted">No topic tags available.</p>
              )}
            </Card>

            <BadgesAndAchievementsCard lc={lc} />
          </div>

          {/* What to Solve Next */}
          <WhatToSolveNextCard lc={lc} targetRole={profile?.target_roles?.[0] || 'Full Stack Developer'} />

          {/* Recent Accepted Submissions */}
          {lc.recentSubmissions.length > 0 && (
            <Card>
              <h2 className="font-display text-lg font-bold text-text-primary mb-3">Recent Accepted Problems</h2>
              <div className="grid sm:grid-cols-2 gap-2.5">
                {lc.recentSubmissions.map((sub) => (
                  <a
                    key={sub.id}
                    href={`https://leetcode.com/problems/${sub.titleSlug}/`}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center justify-between rounded-xl border border-border-subtle bg-bg-elevated px-3.5 py-2.5 text-xs hover:border-amber-500/40"
                  >
                    <div className="min-w-0">
                      <p className="font-medium text-text-primary truncate">{sub.title}</p>
                      <p className="text-[11px] text-text-muted">{new Date(sub.timestamp).toLocaleDateString()}</p>
                    </div>
                    <span className="flex items-center gap-2 text-text-muted shrink-0">
                      <Badge variant="neutral">{sub.lang}</Badge>
                      <ExternalLink className="h-3.5 w-3.5" />
                    </span>
                  </a>
                ))}
              </div>
            </Card>
          )}
        </div>
      )}

      {/* GitHub Connection / Empty State */}
      <Card className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-bg-subtle border border-border-subtle">
            <Github className="h-5 w-5 text-text-primary" />
          </div>
          <div>
            <p className="text-sm font-bold text-text-primary">
              {profile?.github_username ? `GitHub Linked: @${profile.github_username}` : 'GitHub Profile Not Linked'}
            </p>
            <p className="text-xs text-text-secondary">
              {profile?.github_username
                ? 'Your GitHub handle is visible on your RozgaarHub profile and resume header.'
                : 'Link your GitHub username in Profile so recruiters can inspect your repositories.'}
            </p>
          </div>
        </div>
        {profile?.github_username && (
          <a href={`https://github.com/${profile.github_username}`} target="_blank" rel="noreferrer">
            <Button variant="secondary" size="sm">
              View GitHub <ExternalLink className="h-3.5 w-3.5" />
            </Button>
          </a>
        )}
      </Card>
    </div>
  );
}
