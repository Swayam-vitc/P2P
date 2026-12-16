import { useEffect, useState } from 'react';
import { Star, Trash2 } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { supabase } from '@/lib/supabase';
import { Badge, Button, Card, EmptyState, SectionHeader } from '@/components/ui/Primitives';

interface ShortlistRow {
  id: string;
  student_id: string;
  stage: 'shortlisted' | 'interviewing' | 'selected' | 'rejected' | 'archived';
  match_score: number;
  notes: string;
  student?: { full_name: string; college?: string; department?: string; skills?: string[] };
}

export function ShortlistedPage() {
  const { user } = useAuth();
  const { toast } = useToast();

  const [rows, setRows] = useState<ShortlistRow[]>([]);
  const [stageTab, setStageTab] = useState<'all' | 'shortlisted' | 'interviewing' | 'selected' | 'rejected'>('all');

  const load = async () => {
    if (!user) return;
    const { data } = await supabase
      .from('shortlisted_candidates')
      .select('*, student:profiles!shortlisted_candidates_student_id_fkey(full_name, college, department, skills)')
      .eq('recruiter_id', user.id)
      .order('updated_at', { ascending: false });
    if (data) setRows(data as any);
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const updateStage = async (id: string, stage: ShortlistRow['stage']) => {
    await supabase.from('shortlisted_candidates').update({ stage, updated_at: new Date().toISOString() }).eq('id', id);
    setRows((p) => p.map((r) => (r.id === id ? { ...r, stage } : r)));
    toast(`Moved candidate to ${stage}`, 'success');
  };

  const updateNotes = async (id: string, notes: string) => {
    await supabase.from('shortlisted_candidates').update({ notes, updated_at: new Date().toISOString() }).eq('id', id);
    toast('Notes saved', 'info');
  };

  const removeRow = async (id: string) => {
    if (!window.confirm('Remove candidate from shortlist?')) return;
    await supabase.from('shortlisted_candidates').delete().eq('id', id);
    setRows((p) => p.filter((r) => r.id !== id));
    toast('Candidate removed', 'info');
  };

  const visible = rows.filter((r) => stageTab === 'all' || r.stage === stageTab);

  return (
    <div className="space-y-6">
      <SectionHeader
        eyebrow="HIRING PIPELINE"
        title="Shortlisted Candidates"
        description="Move shortlisted students across interview stages and maintain team evaluation notes."
      />

      <div className="flex flex-wrap gap-2">
        {(['all', 'shortlisted', 'interviewing', 'selected', 'rejected'] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setStageTab(tab)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold capitalize border ${
              stageTab === tab ? 'bg-amber-500 text-zinc-950 border-amber-500' : 'bg-bg-elevated text-text-secondary border-border-subtle'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {visible.length === 0 ? (
        <EmptyState
          icon={<Star className="h-6 w-6" />}
          title="No Candidates in This Stage"
          description="Shortlist candidates from Candidate Search or JD Matcher to manage them here."
        />
      ) : (
        <div className="space-y-4">
          {visible.map((row) => (
            <Card key={row.id} className="space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="font-display text-base font-bold text-text-primary">
                    {row.student?.full_name || 'Candidate'}
                  </h3>
                  <p className="text-xs text-text-secondary">
                    {row.student?.college || 'College'} • {row.student?.department || 'CS'} • Match {row.match_score}%
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <select
                    value={row.stage}
                    onChange={(e) => updateStage(row.id, e.target.value as any)}
                    className="rounded-xl border border-border-subtle bg-bg-primary px-3 py-1.5 text-xs font-semibold capitalize"
                  >
                    <option value="shortlisted">Shortlisted</option>
                    <option value="interviewing">Interviewing</option>
                    <option value="selected">Selected</option>
                    <option value="rejected">Rejected</option>
                  </select>
                  <Button variant="danger" size="sm" onClick={() => removeRow(row.id)}>
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {(row.student?.skills || []).slice(0, 6).map((s) => (
                  <Badge key={s} variant="neutral">{s}</Badge>
                ))}
              </div>
              <textarea
                rows={2}
                defaultValue={row.notes || ''}
                onBlur={(e) => updateNotes(row.id, e.target.value)}
                placeholder="Add recruiter interview notes (auto-saves on blur)..."
                className="w-full rounded-xl border border-border-subtle bg-bg-primary px-3 py-2 text-xs"
              />
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
