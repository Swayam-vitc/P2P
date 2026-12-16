import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  Circle,
  Clock,
  RefreshCw,
  Play,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Target,
  Info,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { supabase } from '@/lib/supabase';
import { apiPost } from '@/lib/api';
import { Button, Card, EmptyState, SectionHeader, SkeletonCard, StatCard } from '@/components/ui/Primitives';

interface RoadmapTask {
  id: string;
  title: string;
  explanation?: string;
  hours: number;
  resourceUrl?: string;
  deliverable?: string;
}

interface RichMilestone {
  id: string;
  timeline: string;
  level?: string;
  title: string;
  area: string;
  estimatedHours: number;
  skills: string[];
  outcome: string;
  resources: Array<{ title: string; type: string }>;
  projects: string[];
  tasks: RoadmapTask[];
}

export function RoadmapPage() {
  const { user, profile } = useAuth();
  const { toast } = useToast();

  const [roadmapId, setRoadmapId] = useState<string | null>(null);
  const [targetRole, setTargetRole] = useState(profile?.target_roles?.[0] || 'Full Stack Developer');
  const [milestones, setMilestones] = useState<RichMilestone[]>([]);
  const [completedTasks, setCompletedTasks] = useState<string[]>([]);
  const [expandedMilestones, setExpandedMilestones] = useState<Record<string, boolean>>({ m1: true, m2: true, m3: true });
  const [hasSkillAnalysis, setHasSkillAnalysis] = useState(true);
  const [loading, setLoading] = useState(true);
  const [regenerating, setRegenerating] = useState(false);

  const generateFromAnalysis = async (role: string, missingSkills: string[] = []) => {
    setRegenerating(true);
    try {
      const res = await apiPost<{ targetRole: string; milestones: RichMilestone[] }>('/api/careers/roadmap', {
        targetRole: role,
        missingSkills,
        currentSkills: profile?.skills || [],
      });
      setTargetRole(res.targetRole);
      setMilestones(res.milestones);
      setCompletedTasks([]);

      if (user) {
        const { data } = await supabase
          .from('roadmaps')
          .insert({
            user_id: user.id,
            target_role: res.targetRole,
            milestones: res.milestones,
            completed_tasks: [],
            progress_pct: 0,
          })
          .select('id')
          .single();
        if (data) setRoadmapId(data.id);
      }
      toast('Roadmap generated from your skill gaps!', 'success');
    } catch (err: any) {
      toast(err.message || 'Could not generate roadmap', 'error');
    } finally {
      setRegenerating(false);
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    async function load() {
      if (!user) {
        setHasSkillAnalysis(false);
        setLoading(false);
        return;
      }

      const [roadmapRes, gapRes] = await Promise.all([
        supabase.from('roadmaps').select('*').eq('user_id', user.id).order('updated_at', { ascending: false }).limit(1).maybeSingle(),
        supabase.from('skill_gap_analyses').select('target_role, missing_skills').eq('user_id', user.id).order('created_at', { ascending: false }).limit(1).maybeSingle(),
      ]);

      if (!active) return;

      if (roadmapRes.data && Array.isArray(roadmapRes.data.milestones) && roadmapRes.data.milestones.length > 0) {
        setRoadmapId(roadmapRes.data.id);
        setTargetRole(roadmapRes.data.target_role);
        setMilestones(roadmapRes.data.milestones);
        setCompletedTasks(roadmapRes.data.completed_tasks || []);
        setHasSkillAnalysis(true);
        setLoading(false);
      } else if (gapRes.data) {
        setHasSkillAnalysis(true);
        await generateFromAnalysis(gapRes.data.target_role, gapRes.data.missing_skills || []);
      } else {
        setHasSkillAnalysis(false);
        setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const totalTasks = milestones.reduce((acc, m) => acc + m.tasks.length, 0);
  const progressPct = totalTasks > 0 ? Math.round((completedTasks.length / totalTasks) * 100) : 0;

  const toggleTask = async (taskId: string) => {
    const next = completedTasks.includes(taskId)
      ? completedTasks.filter((id) => id !== taskId)
      : [...completedTasks, taskId];
    setCompletedTasks(next);

    const nextPct = totalTasks > 0 ? Math.round((next.length / totalTasks) * 100) : 0;
    if (user && roadmapId) {
      await supabase
        .from('roadmaps')
        .update({ completed_tasks: next, progress_pct: nextPct, updated_at: new Date().toISOString() })
        .eq('id', roadmapId);
    }
  };

  const nextPendingTask = milestones
    .flatMap((m) => m.tasks.map((t) => ({ ...t, milestone: m.title })))
    .find((t) => !completedTasks.includes(t.id));

  if (loading) {
    return (
      <div className="space-y-4">
        <SkeletonCard lines={2} />
        <SkeletonCard lines={4} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <SectionHeader
        eyebrow="PLAN"
        title="Learning Roadmap"
        description={`Personalized milestones to bridge your skill gaps for ${targetRole}.`}
        actions={
          <div className="flex flex-wrap gap-2">
            <Link to="/student/skill-gap">
              <Button variant="secondary" size="sm">
                <Target className="h-4 w-4" /> From Skill Gaps
              </Button>
            </Link>
            <Button
              variant="primary"
              size="sm"
              loading={regenerating}
              onClick={() => generateFromAnalysis(targetRole)}
            >
              <RefreshCw className="h-4 w-4" /> Regenerate
            </Button>
          </div>
        }
      />

      {!hasSkillAnalysis && milestones.length === 0 ? (
        <EmptyState
          icon={<Target className="h-6 w-6" />}
          title="Skill Gap Analysis Required"
          description="Run a Skill Gap Analysis first so RozgaarHub can generate a personalized learning roadmap tailored to your actual missing skills."
          action={
            <Link to="/student/skill-gap">
              <Button variant="primary" size="sm">Go to Skill Gap Analysis</Button>
            </Link>
          }
        />
      ) : (
        <>
          {/* 4 Metric Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard label="Tasks Completed" value={completedTasks.length} subtext="Persisted progress" icon={<CheckCircle2 className="h-5 w-5" />} tone="green" />
            <StatCard label="Total Tasks" value={totalTasks} subtext={`Across ${milestones.length} milestones`} icon={<Sparkles className="h-5 w-5" />} tone="amber" />
            <StatCard label="Overall Progress" value={`${progressPct}%`} subtext="Recalculated live" icon={<Play className="h-5 w-5" />} tone="blue" />
            <StatCard label="Estimated Duration" value="2–3 mos" subtext="At ~10–12 hrs/week" icon={<Clock className="h-5 w-5" />} tone="amber" />
          </div>

          {/* Highlighted NEXT ACTION Card */}
          <Card glow className="border-amber-500/35 bg-amber-500/5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-amber-500">NEXT ACTION</p>
              <h2 className="font-display text-lg font-bold text-text-primary">
                {nextPendingTask ? nextPendingTask.title : 'All roadmap tasks completed!'}
              </h2>
              {nextPendingTask && (
                <p className="text-xs text-text-secondary">
                  {nextPendingTask.milestone} • ~{nextPendingTask.hours} hours
                </p>
              )}
            </div>
            {nextPendingTask && (
              <Button
                variant="primary"
                size="sm"
                onClick={() => {
                  toggleTask(nextPendingTask.id);
                  toast('Task marked complete!', 'success');
                }}
              >
                <CheckCircle2 className="h-4 w-4" /> Mark Complete
              </Button>
            )}
          </Card>

          {/* Vertical Timeline of Milestones */}
          <div className="relative pl-5 sm:pl-7 space-y-6 before:content-[''] before:absolute before:left-2 sm:before:left-3 before:top-2 before:bottom-2 before:w-0.5 before:bg-border-strong">
            {milestones.map((m, idx) => {
              const doneCount = m.tasks.filter((t) => completedTasks.includes(t.id)).length;
              const mPct = m.tasks.length > 0 ? Math.round((doneCount / m.tasks.length) * 100) : 0;
              const isExpanded = expandedMilestones[m.id] ?? true;

              return (
                <div key={m.id} className="relative">
                  {/* Timeline Node */}
                  <span
                    className={`absolute -left-[22px] sm:-left-[26px] top-6 h-4 w-4 rounded-full border-2 ${
                      mPct === 100
                        ? 'bg-emerald-500 border-emerald-400'
                        : 'bg-amber-500 border-amber-300'
                    }`}
                  />

                  <Card className="space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-amber-500">
                          <span>{m.timeline}</span>
                          <span>•</span>
                          <span>{m.level || (idx === 0 ? 'Foundational' : idx === 1 ? 'Intermediate' : 'Advanced')}</span>
                        </div>
                        <h3 className="font-display text-lg font-bold text-text-primary">{m.title}</h3>
                      </div>

                      <div className="flex items-center gap-3">
                        <span className="text-xs font-semibold text-text-secondary">
                          {doneCount} / {m.tasks.length} tasks
                        </span>
                        <button
                          type="button"
                          onClick={() => setExpandedMilestones((p) => ({ ...p, [m.id]: !isExpanded }))}
                          className="rounded-lg border border-border-subtle p-1.5 text-text-muted hover:text-text-primary"
                          aria-label="Toggle milestone"
                        >
                          {isExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                        </button>
                      </div>
                    </div>

                    {/* Milestone progress bar */}
                    <div className="h-2 rounded-full bg-bg-subtle overflow-hidden">
                      <div
                        className={`h-full transition-all duration-300 ${mPct === 100 ? 'bg-emerald-500' : 'bg-amber-500'}`}
                        style={{ width: `${mPct}%` }}
                      />
                    </div>

                    {isExpanded && (
                      <div className="space-y-3 pt-1">
                        <p className="text-xs text-text-secondary">
                          <strong className="text-text-primary">Target Outcome:</strong> {m.outcome}
                        </p>

                        <div className="space-y-2">
                          {m.tasks.map((task) => {
                            const done = completedTasks.includes(task.id);
                            return (
                              <div
                                key={task.id}
                                className={`rounded-xl border p-3.5 transition-colors ${
                                  done
                                    ? 'border-emerald-500/30 bg-emerald-500/5'
                                    : 'border-border-subtle bg-bg-elevated hover:border-amber-500/35'
                                }`}
                              >
                                <div className="flex items-start justify-between gap-3">
                                  <button
                                    type="button"
                                    onClick={() => toggleTask(task.id)}
                                    className="flex items-start gap-3 text-left flex-1"
                                  >
                                    {done ? (
                                      <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
                                    ) : (
                                      <Circle className="h-4 w-4 text-text-muted shrink-0 mt-0.5" />
                                    )}
                                    <div>
                                      <p className={`text-sm font-semibold ${done ? 'line-through text-text-muted' : 'text-text-primary'}`}>
                                        {task.title}
                                      </p>
                                      {task.explanation && (
                                        <p className="text-xs text-text-secondary mt-0.5">{task.explanation}</p>
                                      )}
                                      <div className="flex flex-wrap items-center gap-3 mt-1.5 text-[11px] text-text-muted">
                                        <span>~{task.hours}h</span>
                                        {task.deliverable && <span>Deliverable: {task.deliverable}</span>}
                                        {task.resourceUrl && (
                                          <a
                                            href={task.resourceUrl}
                                            target="_blank"
                                            rel="noreferrer"
                                            onClick={(e) => e.stopPropagation()}
                                            className="inline-flex items-center gap-1 text-amber-500 hover:underline"
                                          >
                                            Resource <ExternalLink className="h-3 w-3" />
                                          </a>
                                        )}
                                      </div>
                                    </div>
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </Card>
                </div>
              );
            })}
          </div>
        </>
      )}

      <div className="flex items-start gap-2 rounded-xl border border-border-subtle bg-bg-elevated p-4 text-xs text-text-muted">
        <Info className="h-4 w-4 text-amber-500 shrink-0 mt-0.5" />
        <span>
          AI-generated roadmaps are structured guidance to accelerate your preparation and do not guarantee placement.
        </span>
      </div>
    </div>
  );
}
