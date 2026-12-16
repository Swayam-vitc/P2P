import { useMemo, useState } from 'react';
import {
  Award,
  Bookmark,
  CheckCircle2,
  ExternalLink,
  Flame,
  Sparkles,
  Trophy,
  X,
} from 'lucide-react';
import type { LeetCodeStats } from '@/types';
import { Badge, Button, Card } from '@/components/ui/Primitives';

// ============================================================
// 1. TRADITIONAL LEETCODE-STYLE YEARLY CONTRIBUTION HEATMAP
// ============================================================
export function ContributionHeatmap({
  calendar,
  streak,
  totalActiveDays,
  compact = false,
}: {
  calendar: Record<string, number>;
  streak: number;
  totalActiveDays?: number;
  compact?: boolean;
}) {
  const [hoverInfo, setHoverInfo] = useState<{ date: string; count: number } | null>(null);

  const { weeks, computedActiveDays } = useMemo(() => {
    // Normalize calendar unix-second timestamps to YYYY-MM-DD UTC keys
    const dayCounts: Record<string, number> = {};
    let activeDays = 0;
    Object.entries(calendar || {}).forEach(([ts, cnt]) => {
      const ms = Number(ts) * 1000;
      if (!Number.isFinite(ms)) return;
      const d = new Date(ms).toISOString().slice(0, 10);
      const countNum = Number(cnt) || 0;
      dayCounts[d] = (dayCounts[d] || 0) + countNum;
    });
    activeDays = Object.values(dayCounts).filter((v) => v > 0).length;

    const totalWeeks = compact ? 20 : 52;
    const today = new Date();
    const endUtc = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate()));
    const dayOfWeek = endUtc.getUTCDay(); // 0=Sun..6=Sat
    const totalDays = totalWeeks * 7 + dayOfWeek + 1;

    const startUtc = new Date(endUtc);
    startUtc.setUTCDate(startUtc.getUTCDate() - (totalDays - 1));

    const cols: Array<Array<{ date: string; count: number }>> = [];
    let currentWeek: Array<{ date: string; count: number }> = [];

    for (let i = 0; i < totalDays; i++) {
      const cur = new Date(startUtc);
      cur.setUTCDate(startUtc.getUTCDate() + i);
      const key = cur.toISOString().slice(0, 10);
      currentWeek.push({ date: key, count: dayCounts[key] || 0 });
      if (currentWeek.length === 7) {
        cols.push(currentWeek);
        currentWeek = [];
      }
    }
    if (currentWeek.length > 0) cols.push(currentWeek);

    return { weeks: cols, computedActiveDays: activeDays };
  }, [calendar, compact]);

  const cellColor = (count: number) => {
    if (count <= 0) return 'bg-zinc-800/80 dark:bg-[#1f1a14] border-zinc-700/30';
    if (count === 1) return 'bg-amber-900/70 border-amber-700/40';
    if (count <= 3) return 'bg-amber-600/85 border-amber-500/50';
    if (count <= 5) return 'bg-amber-500 border-amber-400/60';
    return 'bg-amber-400 border-amber-300';
  };

  return (
    <Card className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-display text-base font-bold text-text-primary">Submission Activity Heatmap</h3>
          <p className="text-xs text-text-muted">
            {totalActiveDays ?? computedActiveDays} active days • {streak} day current streak
          </p>
        </div>
        <div className="flex items-center gap-2 text-[11px] text-text-muted">
          <span>Less</span>
          <span className="h-3 w-3 rounded-[3px] bg-zinc-800/80 dark:bg-[#1f1a14] border border-zinc-700/30" />
          <span className="h-3 w-3 rounded-[3px] bg-amber-900/70" />
          <span className="h-3 w-3 rounded-[3px] bg-amber-600/85" />
          <span className="h-3 w-3 rounded-[3px] bg-amber-500" />
          <span className="h-3 w-3 rounded-[3px] bg-amber-400" />
          <span>More</span>
        </div>
      </div>

      <div className="overflow-x-auto pb-1">
        <div className="inline-flex gap-1 min-w-max">
          {weeks.map((week, wi) => (
            <div key={wi} className="flex flex-col gap-1">
              {week.map((day) => (
                <button
                  key={day.date}
                  type="button"
                  onMouseEnter={() => setHoverInfo(day)}
                  onFocus={() => setHoverInfo(day)}
                  onMouseLeave={() => setHoverInfo(null)}
                  className={`h-3 w-3 rounded-[3px] border transition-transform hover:scale-125 focus:outline-none ${cellColor(day.count)}`}
                  title={`${day.date}: ${day.count} accepted submission${day.count === 1 ? '' : 's'}`}
                  aria-label={`${day.date}: ${day.count} submissions`}
                />
              ))}
            </div>
          ))}
        </div>
      </div>

      <div className="flex items-center justify-between text-xs text-text-muted min-h-[18px]">
        <span>
          {hoverInfo
            ? `${hoverInfo.date}: ${hoverInfo.count} accepted submission${hoverInfo.count === 1 ? '' : 's'}`
            : 'Hover over any square to inspect daily submissions'}
        </span>
        <span className="inline-flex items-center gap-1 text-amber-500 font-medium">
          <Flame className="h-3.5 w-3.5" /> {streak}d streak
        </span>
      </div>
    </Card>
  );
}

// ============================================================
// 2. BADGES & ACHIEVEMENTS CARD
// ============================================================
export function BadgesAndAchievementsCard({ lc }: { lc: LeetCodeStats }) {
  const milestones = [
    { label: 'First Accepted', unlocked: lc.totalSolved >= 1 },
    { label: '10 Solved', unlocked: lc.totalSolved >= 10 },
    { label: '50 Solved', unlocked: lc.totalSolved >= 50 },
    { label: '100 Solved', unlocked: lc.totalSolved >= 100 },
    { label: '7-Day Streak', unlocked: lc.streak >= 7 },
    { label: 'First Contest', unlocked: lc.contestsAttended >= 1 },
    { label: 'Topic Mastery', unlocked: (lc.topicStats || []).some((t) => t.problemsSolved >= 15) },
  ];

  return (
    <Card className="space-y-5">
      <div className="flex items-center justify-between">
        <h3 className="font-display text-base font-bold text-text-primary flex items-center gap-2">
          <Award className="h-4 w-4 text-amber-500" /> Badges &amp; Achievements
        </h3>
        <Badge variant="amber">{lc.badges.length} LeetCode Badges</Badge>
      </div>

      {/* Real LeetCode Badges */}
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-wider text-text-muted mb-2">
          Verified LeetCode Badges
        </p>
        {lc.badges.length > 0 ? (
          <div className="grid sm:grid-cols-2 gap-2.5">
            {lc.badges.map((b) => (
              <div
                key={b.id}
                className="flex items-center gap-3 rounded-xl border border-amber-500/25 bg-amber-500/5 px-3 py-2.5"
              >
                {b.icon ? (
                  <img
                    src={b.icon.startsWith('http') ? b.icon : `https://leetcode.com${b.icon}`}
                    alt={b.displayName}
                    className="h-7 w-7 object-contain shrink-0"
                  />
                ) : (
                  <Trophy className="h-5 w-5 text-amber-500 shrink-0" />
                )}
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-text-primary truncate">{b.displayName}</p>
                  <p className="text-[11px] text-text-muted">Earned on LeetCode</p>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="rounded-xl border border-border-subtle bg-bg-elevated p-4 text-xs text-text-secondary">
            Your first achievement is waiting—join a contest or build your streak.
          </div>
        )}
      </div>

      {/* RozgaarHub Milestone Chips */}
      <div className="pt-3 border-t border-border-subtle">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-text-muted mb-2.5">
          RozgaarHub Milestones
        </p>
        <div className="flex flex-wrap gap-2">
          {milestones.map((m) => (
            <span
              key={m.label}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium ${
                m.unlocked
                  ? 'border-emerald-500/35 bg-emerald-500/12 text-emerald-400'
                  : 'border-border-subtle bg-bg-subtle/50 text-text-muted opacity-65'
              }`}
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              {m.label}
            </span>
          ))}
        </div>
      </div>
    </Card>
  );
}

// ============================================================
// 3. "WHAT TO SOLVE NEXT" PERSONALIZED RECOMMENDATIONS
// ============================================================
interface CuratedProblem {
  slug: string;
  title: string;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  topics: string[];
  roles: string[];
}

const CURATED_PROBLEMS: CuratedProblem[] = [
  { slug: 'binary-search', title: 'Binary Search', difficulty: 'Easy', topics: ['Array', 'Binary Search'], roles: ['Software Engineer', 'Full Stack Developer'] },
  { slug: 'search-in-rotated-sorted-array', title: 'Search in Rotated Sorted Array', difficulty: 'Medium', topics: ['Array', 'Binary Search'], roles: ['Software Engineer', 'Backend Developer'] },
  { slug: 'koko-eating-bananas', title: 'Koko Eating Bananas', difficulty: 'Medium', topics: ['Binary Search', 'Array'], roles: ['Software Engineer', 'Backend Developer'] },
  { slug: 'group-anagrams', title: 'Group Anagrams', difficulty: 'Medium', topics: ['Hash Table', 'String'], roles: ['Full Stack Developer', 'Frontend Developer'] },
  { slug: 'subarray-sum-equals-k', title: 'Subarray Sum Equals K', difficulty: 'Medium', topics: ['Array', 'Hash Table'], roles: ['Backend Developer', 'Data Analyst'] },
  { slug: 'longest-substring-without-repeating-characters', title: 'Longest Substring Without Repeating Characters', difficulty: 'Medium', topics: ['String', 'Hash Table'], roles: ['Full Stack Developer', 'Frontend Developer'] },
  { slug: 'binary-tree-level-order-traversal', title: 'Binary Tree Level Order Traversal', difficulty: 'Medium', topics: ['Tree', 'Trees', 'Breadth-First Search'], roles: ['Software Engineer', 'Backend Developer'] },
  { slug: 'number-of-islands', title: 'Number of Islands', difficulty: 'Medium', topics: ['Graph', 'Graphs', 'Matrix'], roles: ['Software Engineer', 'Backend Developer'] },
  { slug: 'course-schedule', title: 'Course Schedule', difficulty: 'Medium', topics: ['Graph', 'Graphs'], roles: ['Backend Developer', 'DevOps Engineer'] },
  { slug: 'coin-change', title: 'Coin Change', difficulty: 'Medium', topics: ['Dynamic Programming'], roles: ['Software Engineer', 'Data Scientist'] },
  { slug: 'house-robber', title: 'House Robber', difficulty: 'Medium', topics: ['Dynamic Programming'], roles: ['Software Engineer', 'Data Scientist'] },
  { slug: 'merge-intervals', title: 'Merge Intervals', difficulty: 'Medium', topics: ['Array', 'Greedy'], roles: ['Full Stack Developer', 'Backend Developer'] },
  { slug: 'lru-cache', title: 'LRU Cache', difficulty: 'Medium', topics: ['Hash Table', 'Linked List'], roles: ['Backend Developer', 'System Design'] },
  { slug: 'trapping-rain-water', title: 'Trapping Rain Water', difficulty: 'Hard', topics: ['Array', 'Dynamic Programming'], roles: ['Software Engineer'] },
];

export function WhatToSolveNextCard({
  lc,
  targetRole = 'Full Stack Developer',
}: {
  lc: LeetCodeStats;
  targetRole?: string;
}) {
  const [savedSlugs, setSavedSlugs] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem('rozgaarhub-saved-problems') || '[]');
    } catch {
      return [];
    }
  });
  const [dismissedSlugs, setDismissedSlugs] = useState<string[]>([]);

  const solvedSlugs = useMemo(
    () => new Set((lc.recentSubmissions || []).map((s) => s.titleSlug)),
    [lc.recentSubmissions]
  );

  const easyDominates = lc.easySolved > (lc.mediumSolved + lc.hardSolved) * 1.5;
  const sortedTopics = [...(lc.topicStats || [])].sort((a, b) => a.problemsSolved - b.problemsSolved);
  const weakTopic = sortedTopics[0]?.tagName || 'Binary Search';
  const strongTopic = sortedTopics[sortedTopics.length - 1]?.tagName || 'Array';

  const recommendations = useMemo(() => {
    return CURATED_PROBLEMS.filter((p) => !solvedSlugs.has(p.slug) && !dismissedSlugs.includes(p.slug))
      .map((p) => {
        let score = 0;
        const reasons: string[] = [];
        if (easyDominates && p.difficulty === 'Medium') {
          score += 3;
          reasons.push(`Balances your ${lc.easySolved} Easy vs ${lc.mediumSolved} Medium ratio`);
        }
        if (p.topics.some((t) => t.toLowerCase().includes(weakTopic.toLowerCase()))) {
          score += 3;
          reasons.push(`Strengthens weaker ${weakTopic} topic`);
        }
        if (p.roles.some((r) => r.toLowerCase() === targetRole.toLowerCase())) {
          score += 2;
          reasons.push(`High-frequency pattern for ${targetRole}`);
        }
        if (reasons.length === 0) {
          reasons.push(`Builds ${p.topics.join(' & ')} fluency alongside your ${strongTopic} base`);
        }
        return { ...p, score, reason: reasons.join(' • ') };
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, 4);
  }, [solvedSlugs, dismissedSlugs, easyDominates, lc.easySolved, lc.mediumSolved, weakTopic, strongTopic, targetRole]);

  const toggleSave = (slug: string) => {
    const next = savedSlugs.includes(slug) ? savedSlugs.filter((s) => s !== slug) : [...savedSlugs, slug];
    setSavedSlugs(next);
    localStorage.setItem('rozgaarhub-saved-problems', JSON.stringify(next));
  };

  return (
    <Card className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="font-display text-base font-bold text-text-primary flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-amber-500" /> What to Solve Next
          </h3>
          <p className="text-xs text-text-secondary mt-0.5">
            {easyDominates
              ? `You have strong ${strongTopic} & Easy practice (${lc.easySolved} Easy). Focus on Medium ${weakTopic} problems to improve your DSA balance.`
              : `Personalized for ${targetRole} based on your topic coverage and difficulty balance.`}
          </p>
        </div>
      </div>

      <div className="grid sm:grid-cols-2 gap-3">
        {recommendations.map((prob) => {
          const isSaved = savedSlugs.includes(prob.slug);
          const url = `https://leetcode.com/problems/${prob.slug}/`;
          return (
            <div
              key={prob.slug}
              className="rounded-xl border border-border-subtle bg-bg-elevated p-4 flex flex-col justify-between gap-3 hover:border-amber-500/40 transition-colors"
            >
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <a
                    href={url}
                    target="_blank"
                    rel="noreferrer"
                    className="text-sm font-bold text-text-primary hover:text-amber-400 transition-colors"
                  >
                    {prob.title}
                  </a>
                  <Badge
                    variant={
                      prob.difficulty === 'Hard' ? 'red' : prob.difficulty === 'Medium' ? 'amber' : 'green'
                    }
                  >
                    {prob.difficulty}
                  </Badge>
                </div>
                <div className="flex flex-wrap gap-1">
                  {prob.topics.map((t) => (
                    <Badge key={t} variant="neutral">{t}</Badge>
                  ))}
                </div>
                <p className="text-xs text-text-secondary leading-relaxed">{prob.reason}</p>
              </div>

              <div className="flex items-center justify-between gap-2 pt-2 border-t border-border-subtle">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => toggleSave(prob.slug)}
                    className={`rounded-lg p-1.5 border text-xs ${
                      isSaved ? 'border-amber-500/40 text-amber-500 bg-amber-500/10' : 'border-border-subtle text-text-muted hover:text-text-primary'
                    }`}
                    title={isSaved ? 'Saved' : 'Save problem'}
                  >
                    <Bookmark className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDismissedSlugs((p) => [...p, prob.slug])}
                    className="rounded-lg p-1.5 border border-border-subtle text-text-muted hover:text-rose-400 text-xs"
                    title="Dismiss recommendation"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
                <a href={url} target="_blank" rel="noreferrer">
                  <Button variant="primary" size="sm">
                    Start this problem <ExternalLink className="h-3 w-3" />
                  </Button>
                </a>
              </div>
            </div>
          );
        })}
      </div>
    </Card>
  );
}
