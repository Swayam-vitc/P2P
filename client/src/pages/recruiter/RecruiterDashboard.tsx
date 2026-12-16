import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Users, Briefcase, Star, UserPlus, PlusCircle, FileCheck2, Search } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import { Button, Card, SectionHeader, StatCard } from '@/components/ui/Primitives';

export function RecruiterDashboard() {
  const { user, profile } = useAuth();
  const [counts, setCounts] = useState({
    candidates: 0,
    activeJobs: 0,
    applicants: 0,
    shortlisted: 0,
  });

  useEffect(() => {
    async function load() {
      const [candRes, jobsRes, shortlistRes] = await Promise.all([
        supabase.from('profiles').select('id', { count: 'exact', head: true }).eq('role', 'student'),
        user ? supabase.from('jobs').select('id', { count: 'exact', head: true }).eq('recruiter_id', user.id).eq('status', 'published') : Promise.resolve({ count: 0 }),
        user ? supabase.from('shortlisted_candidates').select('id', { count: 'exact', head: true }).eq('recruiter_id', user.id) : Promise.resolve({ count: 0 }),
      ]);

      let appCount = 0;
      if (user) {
        const { data: myJobs } = await supabase.from('jobs').select('id').eq('recruiter_id', user.id);
        if (myJobs && myJobs.length > 0) {
          const { count } = await supabase
            .from('job_applications')
            .select('id', { count: 'exact', head: true })
            .in('job_id', myJobs.map((j) => j.id));
          appCount = count || 0;
        }
      }

      setCounts({
        candidates: candRes.count || 0,
        activeJobs: (jobsRes as any).count || 0,
        applicants: appCount,
        shortlisted: (shortlistRes as any).count || 0,
      });
    }
    load();
  }, [user]);

  const funnelData = [
    { stage: 'Talent Pool', count: counts.candidates },
    { stage: 'Applicants', count: counts.applicants },
    { stage: 'Shortlisted', count: counts.shortlisted },
    { stage: 'Active Jobs', count: counts.activeJobs },
  ];

  return (
    <div className="space-y-6">
      <SectionHeader
        eyebrow="RECRUITER WORKSPACE"
        title={`Welcome, ${profile?.full_name || 'Recruiter'}`}
        description={`${profile?.company_name || 'Hiring Organization'} • Discover placement-ready students and manage your pipeline.`}
        actions={
          <div className="flex flex-wrap gap-2">
            <Link to="/recruiter/jd-matcher">
              <Button variant="secondary" size="sm"><FileCheck2 className="h-4 w-4" /> Match JD</Button>
            </Link>
            <Link to="/recruiter/post-job">
              <Button variant="primary" size="sm"><PlusCircle className="h-4 w-4" /> Post Job</Button>
            </Link>
          </div>
        }
      />

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Total Candidates" value={counts.candidates} subtext="Verified student profiles" icon={<Users className="h-5 w-5" />} tone="amber" />
        <StatCard label="New Applicants" value={counts.applicants} subtext="Across your postings" icon={<UserPlus className="h-5 w-5" />} tone="blue" />
        <StatCard label="Active Jobs" value={counts.activeJobs} subtext="Published to job board" icon={<Briefcase className="h-5 w-5" />} tone="green" />
        <StatCard label="Shortlisted" value={counts.shortlisted} subtext="In active pipeline" icon={<Star className="h-5 w-5" />} tone="amber" />
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2">
          <h2 className="font-display text-lg font-bold text-text-primary mb-3">Hiring Funnel</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={funnelData}>
                <XAxis dataKey="stage" tick={{ fill: '#94a3b8', fontSize: 12 }} />
                <YAxis allowDecimals={false} tick={{ fill: '#94a3b8', fontSize: 12 }} />
                <Tooltip contentStyle={{ backgroundColor: '#16161c', borderRadius: '12px', fontSize: '12px' }} />
                <Bar dataKey="count" fill="#f59e0b" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="space-y-3">
          <h2 className="font-display text-lg font-bold text-text-primary">Quick Actions</h2>
          <div className="space-y-2.5">
            {[
              { label: 'Post a New Job', to: '/recruiter/post-job', icon: <PlusCircle className="h-4 w-4 text-amber-500" /> },
              { label: 'Search Candidates', to: '/recruiter/candidates', icon: <Search className="h-4 w-4 text-sky-400" /> },
              { label: 'Run JD Matcher', to: '/recruiter/jd-matcher', icon: <FileCheck2 className="h-4 w-4 text-emerald-500" /> },
              { label: 'Review Shortlist', to: '/recruiter/shortlisted', icon: <Star className="h-4 w-4 text-amber-500" /> },
            ].map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className="flex items-center gap-3 rounded-xl border border-border-subtle bg-bg-elevated p-3.5 text-sm font-semibold hover:border-amber-500/40 transition-colors"
              >
                {item.icon}
                <span>{item.label}</span>
              </Link>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
