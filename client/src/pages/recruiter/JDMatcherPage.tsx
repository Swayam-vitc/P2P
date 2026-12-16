import { useEffect, useState } from 'react';
import { FileCheck2, Star, Info } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { supabase } from '@/lib/supabase';
import { apiPost } from '@/lib/api';
import type { UserProfile } from '@/types';
import { Badge, Button, Card, SectionHeader } from '@/components/ui/Primitives';

interface RankedCandidate extends UserProfile {
  matchScore: number;
  matchedSkills: string[];
  missingSkills: string[];
  rationale: string;
  recommendedShortlist: boolean;
}

export function JDMatcherPage() {
  const { user } = useAuth();
  const { toast } = useToast();

  const [jdText, setJdText] = useState(
    'Looking for a Full Stack Engineer with React, TypeScript, Node.js, PostgreSQL, REST APIs, Docker, and Git experience.'
  );
  const [candidates, setCandidates] = useState<UserProfile[]>([]);
  const [extractedSkills, setExtractedSkills] = useState<string[]>([]);
  const [ranked, setRanked] = useState<RankedCandidate[]>([]);
  const [note, setNote] = useState('');
  const [matching, setMatching] = useState(false);

  useEffect(() => {
    supabase
      .from('profiles')
      .select('*')
      .eq('role', 'student')
      .then(({ data }) => {
        if (data) setCandidates(data as UserProfile[]);
      });
  }, []);

  const runMatch = async () => {
    if (!jdText.trim()) {
      toast('Please paste or upload a job description.', 'warning');
      return;
    }
    setMatching(true);
    try {
      const payloadCandidates = candidates.map((c) => ({
        ...c,
        readiness_score: c.profile_completeness || 60,
      }));
      const res = await apiPost<{
        extractedSkills: string[];
        rankedCandidates: RankedCandidate[];
        transparencyNote: string;
      }>('/api/careers/jd-match', {
        jobDescription: jdText,
        candidates: payloadCandidates,
      });
      setExtractedSkills(res.extractedSkills);
      setRanked(res.rankedCandidates);
      setNote(res.transparencyNote);
      toast(`Ranked ${res.rankedCandidates.length} candidates against JD`, 'success');
    } catch (err: any) {
      toast(err.message || 'JD matching failed', 'error');
    } finally {
      setMatching(false);
    }
  };

  const shortlistCandidate = async (c: RankedCandidate) => {
    if (!user) return;
    await supabase.from('shortlisted_candidates').upsert(
      {
        recruiter_id: user.id,
        student_id: c.id,
        stage: 'shortlisted',
        match_score: c.matchScore,
        notes: c.rationale,
      },
      { onConflict: 'recruiter_id,student_id' }
    );
    toast(`Shortlisted ${c.full_name}`, 'success');
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        eyebrow="EXPLAINABLE SCREENING"
        title="JD Matcher"
        description="Extract must-have skills from any job description and rank candidates with transparent match rationales."
      />

      <Card className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label className="text-xs font-semibold uppercase tracking-wider text-text-muted">Job Description</label>
          <label className="text-xs font-medium text-amber-500 cursor-pointer hover:underline">
            Upload .txt / .md JD
            <input
              type="file"
              accept=".txt,.md"
              className="hidden"
              onChange={async (e) => {
                const f = e.target.files?.[0];
                if (f) setJdText(await f.text());
              }}
            />
          </label>
        </div>
        <textarea
          rows={4}
          value={jdText}
          onChange={(e) => setJdText(e.target.value)}
          className="w-full rounded-xl border border-border-subtle bg-bg-primary px-3.5 py-2.5 text-sm"
        />
        <Button variant="primary" loading={matching} onClick={runMatch}>
          <FileCheck2 className="h-4 w-4" /> Rank Candidates
        </Button>
      </Card>

      {extractedSkills.length > 0 && (
        <Card className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-amber-500">Extracted Must-Have Skills</p>
          <div className="flex flex-wrap gap-1.5">
            {extractedSkills.map((s) => <Badge key={s} variant="amber">{s}</Badge>)}
          </div>
        </Card>
      )}

      {ranked.length > 0 && (
        <div className="space-y-3">
          {ranked.map((c) => (
            <Card key={c.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1.5">
                <div className="flex items-center gap-2.5">
                  <h3 className="font-display text-base font-bold text-text-primary">{c.full_name}</h3>
                  <Badge variant={c.matchScore >= 70 ? 'green' : 'amber'}>{c.matchScore}% Match</Badge>
                  {c.recommendedShortlist && <Badge variant="blue">Recommended</Badge>}
                </div>
                <p className="text-xs text-text-secondary">{c.rationale}</p>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {c.matchedSkills.map((s) => <Badge key={s} variant="green">{s}</Badge>)}
                  {c.missingSkills.slice(0, 3).map((s) => <Badge key={s} variant="red">Missing: {s}</Badge>)}
                </div>
              </div>
              <Button variant="secondary" size="sm" onClick={() => shortlistCandidate(c)} className="shrink-0">
                <Star className="h-3.5 w-3.5" /> Shortlist
              </Button>
            </Card>
          ))}
        </div>
      )}

      {note && (
        <div className="flex items-start gap-2 rounded-xl border border-border-subtle bg-bg-elevated p-4 text-xs text-text-muted">
          <Info className="h-4 w-4 text-amber-500 shrink-0 mt-0.5" />
          <span>{note}</span>
        </div>
      )}
    </div>
  );
}
