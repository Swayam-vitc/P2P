import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Info, CheckCircle2, AlertTriangle, ArrowRight, Briefcase, Map } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import type { JobPosting } from '@/types';
import { Badge, Button, Card, ReadinessRing, SectionHeader, SkeletonCard } from '@/components/ui/Primitives';

interface JobFitPrediction {
  job: JobPosting;
  probability: number;
  confidence: 'Low' | 'Moderate' | 'High';
  coveredSkills: string[];
  missingSkills: string[];
  strengths: string[];
  immediateAction: string;
}

const SAMPLE_JOBS: JobPosting[] = [
  {
    id: 'sample-fit-1',
    recruiter_id: 'sample',
    title: 'Full Stack Developer (2026 Grad)',
    company: 'CloudScale Systems (Sample)',
    location: 'Bengaluru / Hybrid',
    work_type: 'Hybrid',
    job_type: 'Full-time',
    experience_level: 'Entry Level',
    compensation: '10 – 14 LPA',
    description: 'React, TypeScript, Node.js, and PostgreSQL product engineering role.',
    responsibilities: [],
    requirements: [],
    skills: ['React', 'TypeScript', 'Node.js', 'PostgreSQL', 'Git'],
    status: 'published',
    created_at: new Date().toISOString(),
    isDemo: true,
  },
  {
    id: 'sample-fit-2',
    recruiter_id: 'sample',
    title: 'Backend Software Engineer',
    company: 'FinPulse Labs (Sample)',
    location: 'Remote',
    work_type: 'Remote',
    job_type: 'Full-time',
    experience_level: 'Entry Level',
    compensation: '12 LPA',
    description: 'Design resilient Python/Node APIs, Redis caching, and Dockerized services.',
    responsibilities: [],
    requirements: [],
    skills: ['Python', 'Node.js', 'PostgreSQL', 'Docker', 'REST APIs'],
    status: 'published',
    created_at: new Date().toISOString(),
    isDemo: true,
  },
];

export function PlacementPredictionPage() {
  const { user, profile } = useAuth();
  const [loading, setLoading] = useState(true);
  const [predictions, setPredictions] = useState<JobFitPrediction[]>([]);

  useEffect(() => {
    let active = true;
    async function load() {
      const [jobsRes, interviewRes] = await Promise.all([
        supabase.from('jobs').select('*').eq('status', 'published').order('created_at', { ascending: false }),
        user
          ? supabase.from('mock_interviews').select('overall_score').eq('user_id', user.id).not('overall_score', 'is', null)
          : Promise.resolve({ data: [] }),
      ]);

      if (!active) return;

      const jobsList: JobPosting[] =
        jobsRes.data && jobsRes.data.length > 0 ? (jobsRes.data as JobPosting[]) : SAMPLE_JOBS;

      const interviewScores = ((interviewRes as any).data || []).map((r: any) => Number(r.overall_score));
      const avgInterview =
        interviewScores.length > 0
          ? Math.round(interviewScores.reduce((a: number, b: number) => a + b, 0) / interviewScores.length)
          : 0;

      const mySkills = Array.from(
        new Set([
          ...(profile?.skills || []),
          ...(profile?.resume_summary?.parsedData?.technicalSkills || []),
        ])
      ).map((s) => s.toLowerCase());

      const hasResume = Boolean(profile?.resume_summary?.lastAtsScore);
      const resumeScore = Number(profile?.resume_summary?.lastAtsScore || 0);
      const hasProjects = Boolean(profile?.portfolio_url || profile?.github_username);
      const hasCoding = Boolean(profile?.leetcode_username);

      const computed: JobFitPrediction[] = jobsList.map((job) => {
        const reqSkills = job.skills.length ? job.skills : ['Problem Solving', 'Git'];
        const covered = reqSkills.filter((req) =>
          mySkills.some((ms) => ms.includes(req.toLowerCase()) || req.toLowerCase().includes(ms))
        );
        const missing = reqSkills.filter((req) => !covered.includes(req));

        const skillFactor = (covered.length / reqSkills.length) * 45;
        const roleAligned = (profile?.target_roles || []).some(
          (r) => job.title.toLowerCase().includes(r.split(' ')[0].toLowerCase())
        )
          ? 15
          : 5;
        const resumeFactor = hasResume ? (resumeScore / 100) * 15 : 0;
        const projectFactor = hasProjects ? 10 : 0;
        const codingFactor = hasCoding ? 8 : 0;
        const interviewFactor = avgInterview > 0 ? (avgInterview / 100) * 7 : 0;

        const probability = Math.min(
          95,
          Math.max(12, Math.round(skillFactor + roleAligned + resumeFactor + projectFactor + codingFactor + interviewFactor))
        );

        const signalsCount = [mySkills.length > 0, hasResume, hasCoding, avgInterview > 0].filter(Boolean).length;
        const confidence: 'Low' | 'Moderate' | 'High' =
          signalsCount >= 3 ? 'High' : signalsCount >= 2 ? 'Moderate' : 'Low';

        const strengths: string[] = [];
        if (covered.length > 0) strengths.push(`Covers ${covered.length}/${reqSkills.length} required skills (${covered.join(', ')})`);
        if (hasResume) strengths.push(`Resume ATS score verified (${resumeScore}/100)`);
        if (avgInterview > 0) strengths.push(`Mock interview average: ${avgInterview}/100`);
        if (strengths.length === 0) strengths.push('Complete your profile & resume to unlock stronger fit signals');

        const immediateAction = missing[0]
          ? `Learn ${missing[0]} via your Learning Roadmap and add project evidence.`
          : !hasResume
          ? 'Upload your resume in Resume Analyzer to raise your match confidence.'
          : 'Complete a role-specific Mock Interview and apply via Job Board.';

        return {
          job,
          probability,
          confidence,
          coveredSkills: covered,
          missingSkills: missing,
          strengths,
          immediateAction,
        };
      });

      setPredictions(computed.sort((a, b) => b.probability - a.probability));
      setLoading(false);
    }
    load();
    return () => {
      active = false;
    };
  }, [user, profile]);

  return (
    <div className="space-y-6">
      <SectionHeader
        eyebrow="JOB-FIT &amp; PREDICTIVE GUIDANCE"
        title="Placement Prediction"
        description="Transparent job-fit estimates calculated from your verified skills, resume completeness, coding signals, and recruiter-posted roles."
      />

      <div className="flex items-start gap-2.5 rounded-xl border border-amber-500/25 bg-amber-500/5 p-4 text-xs text-text-secondary">
        <Info className="h-4 w-4 text-amber-500 shrink-0 mt-0.5" />
        <span>
          This estimate is guidance based on the information in your RozgaarHub profile. It is not a guarantee of selection.
        </span>
      </div>

      {loading ? (
        <SkeletonCard lines={4} />
      ) : (
        <div className="space-y-4">
          {predictions.map((pred) => (
            <Card key={pred.job.id} className="grid lg:grid-cols-12 gap-6 items-center">
              <div className="lg:col-span-3 flex flex-col items-center text-center">
                <ReadinessRing score={pred.probability} size={124} label="Match %" />
                <Badge
                  variant={pred.confidence === 'High' ? 'green' : pred.confidence === 'Moderate' ? 'amber' : 'neutral'}
                  className="mt-3"
                >
                  {pred.confidence} Confidence
                </Badge>
              </div>

              <div className="lg:col-span-9 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="font-display text-lg font-bold text-text-primary">{pred.job.title}</h2>
                      {pred.job.isDemo && <Badge variant="neutral">Sample Role</Badge>}
                    </div>
                    <p className="text-xs text-amber-500 font-medium">
                      {pred.job.company} • {pred.job.location} {pred.job.compensation ? `• ${pred.job.compensation}` : ''}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <Link to="/student/skill-gap">
                      <Button variant="secondary" size="sm">
                        <Map className="h-3.5 w-3.5" /> Improve Match
                      </Button>
                    </Link>
                    <Link to="/student/jobs">
                      <Button variant="primary" size="sm">
                        <Briefcase className="h-3.5 w-3.5" /> View Job
                      </Button>
                    </Link>
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-3 text-xs">
                  <div className="rounded-xl border border-border-subtle bg-bg-elevated p-3 space-y-1.5">
                    <p className="font-semibold text-emerald-500 flex items-center gap-1">
                      <CheckCircle2 className="h-3.5 w-3.5" /> Contributing Strengths
                    </p>
                    {pred.strengths.map((s, i) => (
                      <p key={i} className="text-text-secondary">• {s}</p>
                    ))}
                  </div>
                  <div className="rounded-xl border border-border-subtle bg-bg-elevated p-3 space-y-1.5">
                    <p className="font-semibold text-rose-400 flex items-center gap-1">
                      <AlertTriangle className="h-3.5 w-3.5" /> Gaps to Improve
                    </p>
                    <div className="flex flex-wrap gap-1">
                      {pred.missingSkills.length > 0 ? (
                        pred.missingSkills.map((ms) => <Badge key={ms} variant="red">{ms}</Badge>)
                      ) : (
                        <span className="text-emerald-400">All listed job skills covered!</span>
                      )}
                    </div>
                  </div>
                </div>

                <p className="text-xs text-text-secondary flex items-center gap-1.5">
                  <ArrowRight className="h-3.5 w-3.5 text-amber-500 shrink-0" />
                  <span><strong className="text-text-primary">Immediate Action:</strong> {pred.immediateAction}</span>
                </p>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
