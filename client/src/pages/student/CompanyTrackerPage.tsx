import React, { useEffect, useState } from 'react';
import { Plus, Search, Trash2, Edit3, Building2 } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { supabase } from '@/lib/supabase';
import type { CompanyTrackerItem } from '@/types';
import { Badge, Button, Card, EmptyState, SectionHeader, SkeletonCard } from '@/components/ui/Primitives';

const STATUSES: CompanyTrackerItem['status'][] = ['interested', 'applied', 'assessment', 'interview', 'offer', 'rejected'];

const STATUS_BADGE: Record<CompanyTrackerItem['status'], 'neutral' | 'blue' | 'amber' | 'green' | 'red'> = {
  interested: 'neutral',
  applied: 'blue',
  assessment: 'amber',
  interview: 'amber',
  offer: 'green',
  rejected: 'red',
};

export function CompanyTrackerPage() {
  const { user } = useAuth();
  const { toast } = useToast();

  const [items, setItems] = useState<CompanyTrackerItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [form, setForm] = useState({
    company_name: '',
    role: '',
    status: 'applied' as CompanyTrackerItem['status'],
    application_date: '',
    deadline: '',
    next_action: '',
    notes: '',
  });

  const loadItems = async () => {
    if (!user) {
      setLoading(false);
      return;
    }
    const { data } = await supabase
      .from('company_tracker')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });
    if (data) setItems(data as CompanyTrackerItem[]);
    setLoading(false);
  };

  useEffect(() => {
    loadItems();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.company_name.trim() || !form.role.trim()) {
      toast('Company name and role are required.', 'warning');
      return;
    }

    const payload = {
      company_name: form.company_name.trim(),
      role: form.role.trim(),
      status: form.status,
      application_date: form.application_date || null,
      deadline: form.deadline || null,
      next_action: form.next_action.trim() || null,
      notes: form.notes.trim() || null,
    };

    if (editingId && user) {
      const { error } = await supabase.from('company_tracker').update(payload).eq('id', editingId);
      if (error) {
        toast(error.message, 'error');
        return;
      }
      toast('Application updated!', 'success');
    } else if (user) {
      const { error } = await supabase.from('company_tracker').insert({ ...payload, user_id: user.id });
      if (error) {
        toast(error.message, 'error');
        return;
      }
      toast('Company added to tracker!', 'success');
    }

    setShowForm(false);
    setEditingId(null);
    setForm({ company_name: '', role: '', status: 'applied', application_date: '', deadline: '', next_action: '', notes: '' });
    loadItems();
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Remove this company from your tracker?')) return;
    await supabase.from('company_tracker').delete().eq('id', id);
    setItems((prev) => prev.filter((x) => x.id !== id));
    toast('Removed from tracker.', 'info');
  };

  const filtered = items.filter((it) => {
    const matchesSearch =
      it.company_name.toLowerCase().includes(search.toLowerCase()) ||
      it.role.toLowerCase().includes(search.toLowerCase());
    const matchesStatus = statusFilter === 'all' || it.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="space-y-6">
      <SectionHeader
        eyebrow="APPLICATION PIPELINE"
        title="Company Tracker"
        description="Track every target company, OA deadline, interview stage, and follow-up action in one place."
        actions={
          <Button
            variant="primary"
            size="sm"
            onClick={() => {
              setEditingId(null);
              setShowForm((v) => !v);
            }}
          >
            <Plus className="h-4 w-4" /> Add Application
          </Button>
        }
      />

      {showForm && (
        <Card glow>
          <form onSubmit={handleSave} className="space-y-4">
            <h2 className="font-display text-base font-bold text-text-primary">
              {editingId ? 'Edit Application' : 'New Application'}
            </h2>
            <div className="grid sm:grid-cols-3 gap-4">
              <input
                required
                value={form.company_name}
                onChange={(e) => setForm((p) => ({ ...p, company_name: e.target.value }))}
                placeholder="Company Name"
                className="rounded-xl border border-border-subtle bg-bg-primary px-3.5 py-2.5 text-sm"
              />
              <input
                required
                value={form.role}
                onChange={(e) => setForm((p) => ({ ...p, role: e.target.value }))}
                placeholder="Role (e.g. SDE Intern)"
                className="rounded-xl border border-border-subtle bg-bg-primary px-3.5 py-2.5 text-sm"
              />
              <select
                value={form.status}
                onChange={(e) => setForm((p) => ({ ...p, status: e.target.value as any }))}
                className="rounded-xl border border-border-subtle bg-bg-primary px-3.5 py-2.5 text-sm capitalize"
              >
                {STATUSES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
              <div>
                <label className="block text-[11px] text-text-muted mb-1">Applied Date</label>
                <input
                  type="date"
                  value={form.application_date}
                  onChange={(e) => setForm((p) => ({ ...p, application_date: e.target.value }))}
                  className="w-full rounded-xl border border-border-subtle bg-bg-primary px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-[11px] text-text-muted mb-1">Deadline</label>
                <input
                  type="date"
                  value={form.deadline}
                  onChange={(e) => setForm((p) => ({ ...p, deadline: e.target.value }))}
                  className="w-full rounded-xl border border-border-subtle bg-bg-primary px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-[11px] text-text-muted mb-1">Next Action</label>
                <input
                  value={form.next_action}
                  onChange={(e) => setForm((p) => ({ ...p, next_action: e.target.value }))}
                  placeholder="e.g. Complete OA by Friday"
                  className="w-full rounded-xl border border-border-subtle bg-bg-primary px-3 py-2 text-sm"
                />
              </div>
            </div>
            <textarea
              rows={2}
              value={form.notes}
              onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))}
              placeholder="Notes, referral contact, or interview prep reminders..."
              className="w-full rounded-xl border border-border-subtle bg-bg-primary px-3.5 py-2 text-sm"
            />
            <div className="flex justify-end gap-2">
              <Button type="button" variant="ghost" size="sm" onClick={() => setShowForm(false)}>Cancel</Button>
              <Button type="submit" variant="primary" size="sm">Save</Button>
            </div>
          </form>
        </Card>
      )}

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="h-4 w-4 text-text-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search company or role..."
            className="w-full rounded-xl border border-border-subtle bg-bg-elevated pl-10 pr-3.5 py-2.5 text-sm"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-xl border border-border-subtle bg-bg-elevated px-3.5 py-2.5 text-sm capitalize"
        >
          <option value="all">All Stages</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      </div>

      {loading ? (
        <SkeletonCard lines={4} />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<Building2 className="h-6 w-6" />}
          title="No Applications Tracked Yet"
          description="Add companies you're targeting or have applied to, and keep track of deadlines and next steps."
          action={<Button variant="primary" size="sm" onClick={() => setShowForm(true)}>Add First Company</Button>}
        />
      ) : (
        <div className="grid md:grid-cols-2 gap-4">
          {filtered.map((item) => (
            <Card key={item.id} className="space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="font-display text-base font-bold text-text-primary">{item.company_name}</h3>
                  <p className="text-xs text-text-secondary">{item.role}</p>
                </div>
                <Badge variant={STATUS_BADGE[item.status]} className="capitalize">{item.status}</Badge>
              </div>
              <div className="flex flex-wrap gap-3 text-xs text-text-muted">
                {item.application_date && <span>Applied: {item.application_date}</span>}
                {item.deadline && <span>Deadline: {item.deadline}</span>}
              </div>
              {item.next_action && (
                <p className="text-xs text-amber-500 font-medium">Next: {item.next_action}</p>
              )}
              {item.notes && <p className="text-xs text-text-secondary">{item.notes}</p>}
              <div className="flex justify-end gap-2 pt-2 border-t border-border-subtle">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setEditingId(item.id);
                    setForm({
                      company_name: item.company_name,
                      role: item.role,
                      status: item.status,
                      application_date: item.application_date || '',
                      deadline: item.deadline || '',
                      next_action: item.next_action || '',
                      notes: item.notes || '',
                    });
                    setShowForm(true);
                  }}
                >
                  <Edit3 className="h-3.5 w-3.5" /> Edit
                </Button>
                <Button variant="danger" size="sm" onClick={() => handleDelete(item.id)}>
                  <Trash2 className="h-3.5 w-3.5" /> Delete
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
