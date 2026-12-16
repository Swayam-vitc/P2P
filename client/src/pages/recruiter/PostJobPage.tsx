import React, { useEffect, useState } from 'react';
import { PlusCircle, Eye, CheckCircle2 } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { supabase } from '@/lib/supabase';
import type { JobPosting } from '@/types';
import { Badge, Button, Card, SectionHeader } from '@/components/ui/Primitives';

export function PostJobPage() {
  const { user, profile } = useAuth();
  const { toast } = useToast();

  const [myJobs, setMyJobs] = useState<JobPosting[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [previewMode, setPreviewMode] = useState(false);

  const [form, setForm] = useState({
    title: '',
    company: profile?.company_name || '',
    location: 'Bengaluru / Remote',
    work_type: 'Hybrid',
    job_type: 'Full-time',
    compensation: '',
    description: '',
    responsibilities: '',
    requirements: '',
    skills: 'React, TypeScript, Node.js, PostgreSQL',
    eligibility: '2025 / 2026 Graduates',
    deadline: '',
    status: 'published' as 'draft' | 'published',
  });

  const loadJobs = async () => {
    if (!user) return;
    const { data } = await supabase
      .from('jobs')
      .select('*')
      .eq('recruiter_id', user.id)
      .order('created_at', { ascending: false });
    if (data) setMyJobs(data as JobPosting[]);
  };

  useEffect(() => {
    loadJobs();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (!form.title.trim() || !form.company.trim() || !form.description.trim()) {
      toast('Title, company, and description are required.', 'warning');
      return;
    }
    setSubmitting(true);
    const { error } = await supabase.from('jobs').insert({
      recruiter_id: user.id,
      title: form.title.trim(),
      company: form.company.trim(),
      location: form.location.trim(),
      work_type: form.work_type,
      job_type: form.job_type,
      compensation: form.compensation.trim() || null,
      description: form.description.trim(),
      responsibilities: form.responsibilities.split('\n').map((s) => s.trim()).filter(Boolean),
      requirements: form.requirements.split('\n').map((s) => s.trim()).filter(Boolean),
      skills: form.skills.split(',').map((s) => s.trim()).filter(Boolean),
      eligibility: form.eligibility.trim() || null,
      deadline: form.deadline || null,
      status: form.status,
    });
    setSubmitting(false);

    if (error) {
      toast(error.message, 'error');
      return;
    }
    toast(form.status === 'published' ? 'Job published to Student Job Board!' : 'Job saved as draft.', 'success');
    setForm((p) => ({ ...p, title: '', description: '', responsibilities: '', requirements: '' }));
    loadJobs();
  };

  const togglePublish = async (job: JobPosting) => {
    const next = job.status === 'published' ? 'draft' : 'published';
    await supabase.from('jobs').update({ status: next }).eq('id', job.id);
    setMyJobs((p) => p.map((j) => (j.id === job.id ? { ...j, status: next } : j)));
    toast(`Job ${next === 'published' ? 'published' : 'unpublished'}.`, 'info');
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        eyebrow="RECRUITER HIRING"
        title="Post a Job"
        description="Create and publish opportunities that immediately flow into the student Job Board."
        actions={
          <Button variant="secondary" size="sm" onClick={() => setPreviewMode((v) => !v)}>
            <Eye className="h-4 w-4" /> {previewMode ? 'Edit Form' : 'Live Preview'}
          </Button>
        }
      />

      {previewMode ? (
        <Card glow className="space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display text-xl font-bold text-text-primary">{form.title || 'Job Title'}</h2>
              <p className="text-sm text-amber-500">{form.company || 'Company'} • {form.location}</p>
            </div>
            <Badge variant="amber">{form.job_type}</Badge>
          </div>
          <p className="text-sm text-text-secondary">{form.description || 'Job description preview...'}</p>
          <div className="flex flex-wrap gap-1.5">
            {form.skills.split(',').map((s) => s.trim()).filter(Boolean).map((s) => (
              <Badge key={s} variant="blue">{s}</Badge>
            ))}
          </div>
        </Card>
      ) : (
        <Card>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <input
                required
                value={form.title}
                onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
                placeholder="Job Title (e.g. Software Engineer)"
                className="rounded-xl border border-border-subtle bg-bg-primary px-3.5 py-2.5 text-sm"
              />
              <input
                required
                value={form.company}
                onChange={(e) => setForm((p) => ({ ...p, company: e.target.value }))}
                placeholder="Company Name"
                className="rounded-xl border border-border-subtle bg-bg-primary px-3.5 py-2.5 text-sm"
              />
              <input
                value={form.location}
                onChange={(e) => setForm((p) => ({ ...p, location: e.target.value }))}
                placeholder="Location"
                className="rounded-xl border border-border-subtle bg-bg-primary px-3.5 py-2.5 text-sm"
              />
              <select
                value={form.work_type}
                onChange={(e) => setForm((p) => ({ ...p, work_type: e.target.value }))}
                className="rounded-xl border border-border-subtle bg-bg-primary px-3.5 py-2.5 text-sm"
              >
                <option value="Hybrid">Hybrid</option>
                <option value="Remote">Remote</option>
                <option value="On-site">On-site</option>
              </select>
              <select
                value={form.job_type}
                onChange={(e) => setForm((p) => ({ ...p, job_type: e.target.value }))}
                className="rounded-xl border border-border-subtle bg-bg-primary px-3.5 py-2.5 text-sm"
              >
                <option value="Full-time">Full-time</option>
                <option value="Internship">Internship</option>
                <option value="Contract">Contract</option>
              </select>
              <input
                value={form.compensation}
                onChange={(e) => setForm((p) => ({ ...p, compensation: e.target.value }))}
                placeholder="Compensation (e.g. 12 LPA)"
                className="rounded-xl border border-border-subtle bg-bg-primary px-3.5 py-2.5 text-sm"
              />
            </div>

            <textarea
              required
              rows={3}
              value={form.description}
              onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
              placeholder="Role summary and impact..."
              className="w-full rounded-xl border border-border-subtle bg-bg-primary px-3.5 py-2.5 text-sm"
            />

            <div className="grid sm:grid-cols-2 gap-4">
              <textarea
                rows={3}
                value={form.responsibilities}
                onChange={(e) => setForm((p) => ({ ...p, responsibilities: e.target.value }))}
                placeholder="Responsibilities (one per line)"
                className="w-full rounded-xl border border-border-subtle bg-bg-primary px-3.5 py-2.5 text-sm"
              />
              <textarea
                rows={3}
                value={form.requirements}
                onChange={(e) => setForm((p) => ({ ...p, requirements: e.target.value }))}
                placeholder="Requirements (one per line)"
                className="w-full rounded-xl border border-border-subtle bg-bg-primary px-3.5 py-2.5 text-sm"
              />
            </div>

            <div className="grid sm:grid-cols-3 gap-4">
              <input
                value={form.skills}
                onChange={(e) => setForm((p) => ({ ...p, skills: e.target.value }))}
                placeholder="Skills (comma-separated)"
                className="rounded-xl border border-border-subtle bg-bg-primary px-3.5 py-2.5 text-sm"
              />
              <input
                value={form.eligibility}
                onChange={(e) => setForm((p) => ({ ...p, eligibility: e.target.value }))}
                placeholder="Eligibility (e.g. 2026 batch)"
                className="rounded-xl border border-border-subtle bg-bg-primary px-3.5 py-2.5 text-sm"
              />
              <input
                type="date"
                value={form.deadline}
                onChange={(e) => setForm((p) => ({ ...p, deadline: e.target.value }))}
                className="rounded-xl border border-border-subtle bg-bg-primary px-3.5 py-2.5 text-sm"
              />
            </div>

            <div className="flex flex-wrap items-center justify-end gap-3">
              <select
                value={form.status}
                onChange={(e) => setForm((p) => ({ ...p, status: e.target.value as any }))}
                className="rounded-xl border border-border-subtle bg-bg-primary px-3 py-2 text-xs font-semibold"
              >
                <option value="published">Publish Immediately</option>
                <option value="draft">Save as Draft</option>
              </select>
              <Button type="submit" variant="primary" loading={submitting}>
                <PlusCircle className="h-4 w-4" /> Submit Job
              </Button>
            </div>
          </form>
        </Card>
      )}

      {myJobs.length > 0 && (
        <Card className="space-y-3">
          <h2 className="font-display text-lg font-bold text-text-primary">Your Posted Jobs</h2>
          <div className="space-y-2.5">
            {myJobs.map((j) => (
              <div key={j.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border-subtle bg-bg-elevated p-3.5">
                <div>
                  <p className="font-semibold text-sm text-text-primary">{j.title}</p>
                  <p className="text-xs text-text-muted">{j.company} • {j.location}</p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant={j.status === 'published' ? 'green' : 'neutral'}>
                    <CheckCircle2 className="h-3 w-3" /> {j.status}
                  </Badge>
                  <Button variant="secondary" size="sm" onClick={() => togglePublish(j)}>
                    {j.status === 'published' ? 'Unpublish' : 'Publish'}
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
