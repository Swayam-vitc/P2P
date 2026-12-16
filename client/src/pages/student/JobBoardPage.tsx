import { useEffect, useState } from 'react';
import { Briefcase, MapPin, Search, Bookmark, CheckCircle2, X } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { supabase } from '@/lib/supabase';
import type { JobPosting } from '@/types';
import { Badge, Button, Card, SectionHeader, SkeletonCard } from '@/components/ui/Primitives';

const DEMO_JOBS: JobPosting[] = [
  {
    id: 'demo-job-1',
    recruiter_id: 'demo',
    title: 'Full Stack Engineer (Fresher / 2026 Batch)',
    company: 'CloudScale Systems (Sample)',
    location: 'Bengaluru / Remote',
    work_type: 'Hybrid',
    job_type: 'Full-time',
    experience_level: 'Entry Level / Fresher',
    compensation: '10 – 14 LPA',
    description: 'Build customer-facing React + TypeScript dashboards and Node.js/PostgreSQL APIs with a mentored engineering team.',
    responsibilities: ['Develop modular React UI components', 'Design RESTful endpoints and SQL queries', 'Write unit and integration tests'],
    requirements: ['B.Tech/B.E. in CS or related field', 'Strong fundamentals in DSA & web engineering'],
    skills: ['React', 'TypeScript', 'Node.js', 'PostgreSQL', 'Git'],
    eligibility: '2025 / 2026 Graduates • 7.0+ CGPA',
    deadline: '2026-12-30',
    status: 'published',
    created_at: new Date().toISOString(),
    isDemo: true,
  },
  {
    id: 'demo-job-2',
    recruiter_id: 'demo',
    title: 'Data & ML Analyst Intern',
    company: 'FinPulse Analytics (Sample)',
    location: 'Mumbai',
    work_type: 'On-site',
    job_type: 'Internship',
    experience_level: 'Internship',
    compensation: '₹45,000 / month',
    description: 'Analyze product funnels, build SQL/Python pipelines, and create executive KPI dashboards.',
    responsibilities: ['Write optimized SQL queries', 'Build predictive churn prototypes in Python'],
    requirements: ['Proficiency in Python, Pandas, and SQL'],
    skills: ['Python', 'SQL', 'Pandas', 'Statistics', 'Tableau'],
    eligibility: 'Final / Pre-final year students',
    deadline: '2026-12-25',
    status: 'published',
    created_at: new Date().toISOString(),
    isDemo: true,
  },
];

export function JobBoardPage() {
  const { user, profile } = useAuth();
  const { toast } = useToast();

  const [jobs, setJobs] = useState<JobPosting[]>([]);
  const [applications, setApplications] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [workFilter, setWorkFilter] = useState('all');
  const [selectedJob, setSelectedJob] = useState<JobPosting | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      const { data: liveJobs } = await supabase
        .from('jobs')
        .select('*')
        .eq('status', 'published')
        .order('created_at', { ascending: false });

      if (!active) return;
      if (liveJobs && liveJobs.length > 0) {
        setJobs(liveJobs as JobPosting[]);
      } else {
        setJobs(DEMO_JOBS);
      }

      if (user) {
        const { data: apps } = await supabase
          .from('job_applications')
          .select('job_id, status')
          .eq('student_id', user.id);
        if (apps) {
          const map: Record<string, string> = {};
          apps.forEach((a) => {
            map[a.job_id] = a.status;
          });
          setApplications(map);
        }
      }
      setLoading(false);
    }
    load();
    return () => {
      active = false;
    };
  }, [user]);

  const computeMatch = (job: JobPosting) => {
    const userSkills = (profile?.skills || []).map((s) => s.toLowerCase());
    if (job.skills.length === 0) return 70;
    const hits = job.skills.filter((s) => userSkills.some((us) => us.includes(s.toLowerCase()) || s.toLowerCase().includes(us)));
    return Math.min(98, Math.max(35, Math.round((hits.length / job.skills.length) * 100)));
  };

  const handleAction = async (job: JobPosting, nextStatus: 'saved' | 'applied') => {
    if (job.isDemo) {
      setApplications((p) => ({ ...p, [job.id]: nextStatus }));
      toast(nextStatus === 'applied' ? 'Demo application recorded locally!' : 'Demo job saved!', 'info');
      return;
    }
    if (!user) return;
    const { error } = await supabase.from('job_applications').upsert(
      {
        job_id: job.id,
        student_id: user.id,
        status: nextStatus,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'job_id,student_id' }
    );
    if (error) {
      toast(error.message, 'error');
      return;
    }
    setApplications((p) => ({ ...p, [job.id]: nextStatus }));
    toast(nextStatus === 'applied' ? `Applied to ${job.title}!` : `Saved ${job.title}`, 'success');
  };

  const filtered = jobs.filter((j) => {
    const q = search.toLowerCase();
    const matchesQ =
      j.title.toLowerCase().includes(q) ||
      j.company.toLowerCase().includes(q) ||
      j.skills.some((s) => s.toLowerCase().includes(q));
    const matchesWork = workFilter === 'all' || j.work_type.toLowerCase() === workFilter;
    return matchesQ && matchesWork;
  });

  return (
    <div className="space-y-6">
      <SectionHeader
        eyebrow="OPPORTUNITY DISCOVERY"
        title="Job Board"
        description="Explore verified roles posted by recruiters on RozgaarHub with instant skill-match scoring."
      />

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="h-4 w-4 text-text-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by role, company, or skill..."
            className="w-full rounded-xl border border-border-subtle bg-bg-elevated pl-10 pr-3.5 py-2.5 text-sm"
          />
        </div>
        <select
          value={workFilter}
          onChange={(e) => setWorkFilter(e.target.value)}
          className="rounded-xl border border-border-subtle bg-bg-elevated px-3.5 py-2.5 text-sm"
        >
          <option value="all">All Work Types</option>
          <option value="remote">Remote</option>
          <option value="hybrid">Hybrid</option>
          <option value="on-site">On-site</option>
        </select>
      </div>

      {loading ? (
        <SkeletonCard lines={4} />
      ) : (
        <div className="grid md:grid-cols-2 gap-4">
          {filtered.map((job) => {
            const match = computeMatch(job);
            const appStatus = applications[job.id];
            return (
              <Card key={job.id} className="flex flex-col justify-between space-y-4">
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-display text-base font-bold text-text-primary">{job.title}</h3>
                      <p className="text-xs text-text-secondary flex items-center gap-2 mt-0.5">
                        <span>{job.company}</span>
                        <span>•</span>
                        <span className="inline-flex items-center gap-1"><MapPin className="h-3 w-3" /> {job.location}</span>
                      </p>
                    </div>
                    <Badge variant={match >= 70 ? 'green' : 'amber'}>{match}% Match</Badge>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    <Badge variant="blue">{job.job_type}</Badge>
                    <Badge variant="neutral">{job.work_type}</Badge>
                    {job.compensation && <Badge variant="amber">{job.compensation}</Badge>}
                    {job.isDemo && <Badge variant="neutral">Demo Sample</Badge>}
                  </div>

                  <p className="text-xs text-text-secondary line-clamp-2">{job.description}</p>

                  <div className="flex flex-wrap gap-1.5">
                    {job.skills.slice(0, 5).map((s) => (
                      <Badge key={s} variant="neutral">{s}</Badge>
                    ))}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-3 border-t border-border-subtle">
                  <Button variant="ghost" size="sm" onClick={() => setSelectedJob(job)}>
                    View Details
                  </Button>
                  <div className="flex gap-2">
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => handleAction(job, 'saved')}
                    >
                      <Bookmark className="h-3.5 w-3.5" /> {appStatus === 'saved' ? 'Saved' : 'Save'}
                    </Button>
                    <Button
                      variant="primary"
                      size="sm"
                      disabled={appStatus === 'applied'}
                      onClick={() => handleAction(job, 'applied')}
                    >
                      {appStatus === 'applied' ? (
                        <>
                          <CheckCircle2 className="h-3.5 w-3.5" /> Applied
                        </>
                      ) : (
                        <>
                          <Briefcase className="h-3.5 w-3.5" /> Apply
                        </>
                      )}
                    </Button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Job Detail Modal */}
      {selectedJob && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <Card glow className="max-w-2xl w-full max-h-[85vh] overflow-y-auto space-y-4">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="font-display text-xl font-bold text-text-primary">{selectedJob.title}</h2>
                <p className="text-sm text-amber-500 font-medium">{selectedJob.company} • {selectedJob.location}</p>
              </div>
              <button onClick={() => setSelectedJob(null)} className="text-text-muted hover:text-text-primary">
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="text-sm text-text-secondary leading-relaxed">{selectedJob.description}</p>
            {selectedJob.responsibilities?.length > 0 && (
              <div>
                <h4 className="text-xs font-semibold uppercase tracking-wider text-text-muted mb-1.5">Responsibilities</h4>
                <ul className="list-disc list-inside text-xs text-text-secondary space-y-1">
                  {selectedJob.responsibilities.map((r, i) => <li key={i}>{r}</li>)}
                </ul>
              </div>
            )}
            {selectedJob.requirements?.length > 0 && (
              <div>
                <h4 className="text-xs font-semibold uppercase tracking-wider text-text-muted mb-1.5">Requirements</h4>
                <ul className="list-disc list-inside text-xs text-text-secondary space-y-1">
                  {selectedJob.requirements.map((r, i) => <li key={i}>{r}</li>)}
                </ul>
              </div>
            )}
            <div className="flex justify-end gap-2 pt-3 border-t border-border-subtle">
              <Button variant="secondary" size="sm" onClick={() => setSelectedJob(null)}>Close</Button>
              <Button variant="primary" size="sm" onClick={() => handleAction(selectedJob, 'applied')}>Apply Now</Button>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
