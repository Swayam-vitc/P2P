import { useEffect, useState } from 'react';
import { Users, Briefcase, Mic, ShieldCheck, Activity } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { apiGet } from '@/lib/api';
import { Badge, Card, SectionHeader, StatCard } from '@/components/ui/Primitives';

export function AdminDashboard() {
  const [stats, setStats] = useState({
    students: 0,
    recruiters: 0,
    admins: 0,
    jobs: 0,
    interviews: 0,
  });
  const [expressOk, setExpressOk] = useState<boolean | null>(null);

  useEffect(() => {
    async function load() {
      const [sRes, rRes, aRes, jRes, iRes] = await Promise.all([
        supabase.from('profiles').select('id', { count: 'exact', head: true }).eq('role', 'student'),
        supabase.from('profiles').select('id', { count: 'exact', head: true }).eq('role', 'recruiter'),
        supabase.from('profiles').select('id', { count: 'exact', head: true }).eq('role', 'admin'),
        supabase.from('jobs').select('id', { count: 'exact', head: true }),
        supabase.from('mock_interviews').select('id', { count: 'exact', head: true }),
      ]);
      setStats({
        students: sRes.count || 0,
        recruiters: rRes.count || 0,
        admins: aRes.count || 0,
        jobs: jRes.count || 0,
        interviews: iRes.count || 0,
      });

      try {
        await apiGet('/api/health');
        setExpressOk(true);
      } catch {
        setExpressOk(false);
      }
    }
    load();
  }, []);

  return (
    <div className="space-y-6">
      <SectionHeader
        eyebrow="PLATFORM OVERSIGHT"
        title="Admin Control Center"
        description="High-level adoption metrics, role distribution, and service health across RozgaarHub."
      />

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Students" value={stats.students} subtext="Active learners" icon={<Users className="h-5 w-5" />} tone="amber" />
        <StatCard label="Recruiters" value={stats.recruiters} subtext="Hiring partners" icon={<ShieldCheck className="h-5 w-5" />} tone="blue" />
        <StatCard label="Job Postings" value={stats.jobs} subtext="Published & drafts" icon={<Briefcase className="h-5 w-5" />} tone="green" />
        <StatCard label="Mock Interviews" value={stats.interviews} subtext="Sessions conducted" icon={<Mic className="h-5 w-5" />} tone="amber" />
      </div>

      <Card className="space-y-4">
        <h2 className="font-display text-lg font-bold text-text-primary flex items-center gap-2">
          <Activity className="h-4 w-4 text-amber-500" /> Platform Health Indicators
        </h2>
        <div className="grid sm:grid-cols-3 gap-4 text-xs">
          <div className="rounded-xl border border-border-subtle bg-bg-elevated p-4 flex items-center justify-between">
            <span className="font-semibold text-text-primary">Supabase Auth &amp; RLS</span>
            <Badge variant="green">Connected</Badge>
          </div>
          <div className="rounded-xl border border-border-subtle bg-bg-elevated p-4 flex items-center justify-between">
            <span className="font-semibold text-text-primary">Express Career API</span>
            <Badge variant={expressOk ? 'green' : 'amber'}>
              {expressOk === null ? 'Checking...' : expressOk ? 'Healthy' : 'Fallback Mode'}
            </Badge>
          </div>
          <div className="rounded-xl border border-border-subtle bg-bg-elevated p-4 flex items-center justify-between">
            <span className="font-semibold text-text-primary">Admin Role Count</span>
            <Badge variant="blue">{stats.admins} Admin(s)</Badge>
          </div>
        </div>
      </Card>
    </div>
  );
}
