import { useEffect, useState } from 'react';
import { Search, Star, X, GraduationCap, Code2 } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { supabase } from '@/lib/supabase';
import type { UserProfile } from '@/types';
import { Badge, Button, Card, EmptyState, SectionHeader, SkeletonCard } from '@/components/ui/Primitives';

export function CandidateSearchPage() {
  const { user } = useAuth();
  const { toast } = useToast();

  const [candidates, setCandidates] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [gradFilter, setGradFilter] = useState('all');
  const [drawerCandidate, setDrawerCandidate] = useState<UserProfile | null>(null);

  useEffect(() => {
    supabase
      .from('profiles')
      .select('*')
      .eq('role', 'student')
      .order('profile_completeness', { ascending: false })
      .then(({ data }) => {
        if (data) setCandidates(data as UserProfile[]);
        setLoading(false);
      });
  }, []);

  const handleShortlist = async (candidate: UserProfile) => {
    if (!user) return;
    const { error } = await supabase.from('shortlisted_candidates').upsert(
      {
        recruiter_id: user.id,
        student_id: candidate.id,
        stage: 'shortlisted',
        match_score: candidate.profile_completeness || 70,
      },
      { onConflict: 'recruiter_id,student_id' }
    );
    if (error) {
      toast(error.message, 'error');
      return;
    }
    toast(`${candidate.full_name} added to Shortlist!`, 'success');
  };

  const filtered = candidates.filter((c) => {
    const q = search.toLowerCase();
    const matchesQ =
      c.full_name.toLowerCase().includes(q) ||
      (c.college || '').toLowerCase().includes(q) ||
      (c.skills || []).some((s) => s.toLowerCase().includes(q)) ||
      (c.target_roles || []).some((r) => r.toLowerCase().includes(q));
    const matchesGrad = gradFilter === 'all' || String(c.graduation_year) === gradFilter;
    return matchesQ && matchesGrad;
  });

  return (
    <div className="space-y-6">
      <SectionHeader
        eyebrow="TALENT DISCOVERY"
        title="Candidate Search"
        description="Search verified student profiles by skills, college, target role, and readiness signals."
      />

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="h-4 w-4 text-text-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, skill (React, Python), college, or role..."
            className="w-full rounded-xl border border-border-subtle bg-bg-elevated pl-10 pr-3.5 py-2.5 text-sm"
          />
        </div>
        <select
          value={gradFilter}
          onChange={(e) => setGradFilter(e.target.value)}
          className="rounded-xl border border-border-subtle bg-bg-elevated px-3.5 py-2.5 text-sm"
        >
          <option value="all">All Grad Years</option>
          <option value="2025">2025</option>
          <option value="2026">2026</option>
          <option value="2027">2027</option>
        </select>
      </div>

      {loading ? (
        <SkeletonCard lines={4} />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<Search className="h-6 w-6" />}
          title="No Matching Candidates"
          description="Try broadening your search terms or clearing the graduation year filter."
        />
      ) : (
        <div className="grid md:grid-cols-2 gap-4">
          {filtered.map((c) => (
            <Card key={c.id} className="flex flex-col justify-between space-y-4">
              <div className="space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-display text-base font-bold text-text-primary">{c.full_name}</h3>
                    <p className="text-xs text-text-secondary flex items-center gap-1.5 mt-0.5">
                      <GraduationCap className="h-3.5 w-3.5 text-amber-500" />
                      {c.college || 'University'} • {c.department || 'CS'} {c.graduation_year ? `(${c.graduation_year})` : ''}
                    </p>
                  </div>
                  <Badge variant="amber">{c.profile_completeness}% Ready</Badge>
                </div>

                {c.target_roles?.length > 0 && (
                  <p className="text-xs text-text-muted">Target: {c.target_roles.join(', ')}</p>
                )}

                <div className="flex flex-wrap gap-1.5">
                  {(c.skills || []).slice(0, 6).map((s) => (
                    <Badge key={s} variant="neutral">{s}</Badge>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-border-subtle">
                <Button variant="ghost" size="sm" onClick={() => setDrawerCandidate(c)}>
                  View Profile
                </Button>
                <Button variant="primary" size="sm" onClick={() => handleShortlist(c)}>
                  <Star className="h-3.5 w-3.5" /> Shortlist
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      {drawerCandidate && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-md bg-bg-elevated border-l border-border-subtle h-full p-6 overflow-y-auto space-y-5">
            <div className="flex items-start justify-between">
              <div>
                <h2 className="font-display text-xl font-bold text-text-primary">{drawerCandidate.full_name}</h2>
                <p className="text-xs text-amber-500">{drawerCandidate.college} • {drawerCandidate.department}</p>
              </div>
              <button onClick={() => setDrawerCandidate(null)} className="text-text-muted hover:text-text-primary">
                <X className="h-5 w-5" />
              </button>
            </div>
            {drawerCandidate.career_goals && (
              <p className="text-sm text-text-secondary">{drawerCandidate.career_goals}</p>
            )}
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-text-muted mb-2">Skills</p>
              <div className="flex flex-wrap gap-1.5">
                {(drawerCandidate.skills || []).map((s) => <Badge key={s} variant="green">{s}</Badge>)}
              </div>
            </div>
            {drawerCandidate.leetcode_username && (
              <div className="rounded-xl border border-border-subtle bg-bg-card p-3 text-xs flex items-center gap-2">
                <Code2 className="h-4 w-4 text-amber-500" />
                <span>LeetCode: @{drawerCandidate.leetcode_username}</span>
              </div>
            )}
            <Button variant="primary" className="w-full" onClick={() => handleShortlist(drawerCandidate)}>
              <Star className="h-4 w-4" /> Add to Shortlist
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
