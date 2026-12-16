import { useEffect, useState } from 'react';
import {
  Printer,
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  Save,
  DownloadCloud,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { supabase } from '@/lib/supabase';
import type { ResumeDraftData } from '@/types';
import { Button, Card, SectionHeader } from '@/components/ui/Primitives';

const DRAFT_STORAGE_KEY = 'rozgaarhub-resume-draft';

const DEFAULT_DATA: ResumeDraftData = {
  contact: {
    fullName: 'Swayam Gupta',
    email: 'swayam@college.edu',
    phone: '+91 98765 43210',
    location: 'Bengaluru, India',
    linkedin: 'linkedin.com/in/swayam',
    github: 'github.com/swayam',
    portfolio: '',
  },
  summary:
    'Final-year Computer Science student specializing in full-stack TypeScript, React, Node.js, and PostgreSQL. Built scalable web platforms and solved 250+ DSA problems.',
  education: [
    { id: 'ed1', school: 'National Institute of Technology', degree: 'B.Tech in Computer Science & Engineering', year: '2022 – 2026', gpa: '8.7 / 10' },
  ],
  experience: [
    {
      id: 'ex1',
      company: 'CloudScale Systems',
      role: 'Software Engineer Intern',
      duration: 'May 2025 – Jul 2025',
      bullets: '• Built RESTful analytics endpoints in Node.js and PostgreSQL, reducing p95 latency by 32%.\n• Automated CI/CD test suites using GitHub Actions and Docker.',
    },
  ],
  projects: [
    {
      id: 'pr1',
      name: 'RozgaarHub Placement Engine',
      tech: 'React, TypeScript, Express, FastAPI, Supabase',
      link: 'github.com/swayam/rozgaarhub',
      bullets: '• Engineered ATS resume scoring and skill-gap radar charts serving 500+ student profiles.\n• Integrated live LeetCode GraphQL telemetry and Piston sandboxed code execution.',
    },
  ],
  skills: ['React', 'TypeScript', 'Node.js', 'PostgreSQL', 'Python', 'Docker', 'Tailwind CSS', 'Git'],
  certifications: ['AWS Certified Cloud Practitioner'],
  achievements: ['Finalist — National Smart Campus Hackathon 2025'],
};

type TemplateId = 'modern-amber' | 'classic-executive' | 'minimalist-tech';

export function ResumeBuilderPage() {
  const { user, profile } = useAuth();
  const { toast } = useToast();

  const [step, setStep] = useState<'contact' | 'experience' | 'projects' | 'skills'>('contact');
  const [templateId, setTemplateId] = useState<TemplateId>('modern-amber');
  const [accentColor, setAccentColor] = useState('#1e3a8a');
  const [fontFamily, setFontFamily] = useState<'Inter' | 'Plus Jakarta Sans' | 'Georgia'>('Inter');
  const [skillInput, setSkillInput] = useState('');
  const [saving, setSaving] = useState(false);

  const [data, setData] = useState<ResumeDraftData>(() => {
    try {
      const cached = localStorage.getItem(DRAFT_STORAGE_KEY);
      if (cached) return JSON.parse(cached);
    } catch {
      // ignore
    }
    return DEFAULT_DATA;
  });

  useEffect(() => {
    localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(data));
  }, [data]);

  useEffect(() => {
    if (profile && !localStorage.getItem(DRAFT_STORAGE_KEY)) {
      setData((prev) => ({
        ...prev,
        contact: {
          ...prev.contact,
          fullName: profile.full_name || prev.contact.fullName,
          email: profile.email || prev.contact.email,
        },
        skills: profile.skills?.length ? profile.skills : prev.skills,
      }));
    }
  }, [profile]);

  const saveDraftToSupabase = async () => {
    if (!user) {
      toast('Saved locally in browser storage.', 'info');
      return;
    }
    setSaving(true);
    const { error } = await supabase.from('resume_drafts').insert({
      user_id: user.id,
      title: `${data.contact.fullName} Resume`,
      template_id: templateId,
      accent_color: accentColor,
      font_family: fontFamily,
      data,
    });
    setSaving(false);
    if (error) {
      toast(error.message, 'error');
      return;
    }
    toast('Resume draft saved to your RozgaarHub account!', 'success');
  };

  const importFromAnalyzedResume = async () => {
    if (profile?.resume_summary?.parsedData) {
      const pd = profile.resume_summary.parsedData;
      setData((prev) => ({
        ...prev,
        contact: {
          ...prev.contact,
          fullName: pd.contact?.name || prev.contact.fullName,
          email: pd.contact?.email || prev.contact.email,
          phone: pd.contact?.phone || prev.contact.phone,
          linkedin: pd.contact?.linkedin || prev.contact.linkedin,
          github: pd.contact?.github || prev.contact.github,
        },
        skills: pd.technicalSkills?.length ? pd.technicalSkills : prev.skills,
      }));
      toast('Populated fields from your latest analyzed resume!', 'success');
      return;
    }
    toast('No analyzed resume found yet. Scan one in Resume Analyzer first.', 'warning');
  };

  const moveItem = <T,>(arr: T[], idx: number, dir: -1 | 1): T[] => {
    const next = [...arr];
    const target = idx + dir;
    if (target < 0 || target >= next.length) return next;
    [next[idx], next[target]] = [next[target], next[idx]];
    return next;
  };

  return (
    <div className="space-y-6">
      <div className="no-print">
        <SectionHeader
          eyebrow="ATS RESUME STUDIO"
          title="Resume Builder"
          description="Edit your structured resume with live A4 preview, switch ATS-friendly templates, and export to PDF."
          actions={
            <div className="flex flex-wrap gap-2">
              <Button variant="secondary" size="sm" onClick={importFromAnalyzedResume}>
                <DownloadCloud className="h-4 w-4" /> Import Analyzed
              </Button>
              <Button variant="secondary" size="sm" loading={saving} onClick={saveDraftToSupabase}>
                <Save className="h-4 w-4" /> Save Draft
              </Button>
              <Button variant="primary" size="sm" onClick={() => window.print()}>
                <Printer className="h-4 w-4" /> Export PDF
              </Button>
            </div>
          }
        />
      </div>

      <div className="grid xl:grid-cols-12 gap-6 items-start">
        {/* Editor Panel */}
        <Card className="xl:col-span-5 space-y-5 no-print">
          {/* Template & Style Controls */}
          <div className="grid grid-cols-3 gap-2">
            {[
              { id: 'modern-amber', label: 'Modern Navy' },
              { id: 'classic-executive', label: 'Classic' },
              { id: 'minimalist-tech', label: 'Minimalist' },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTemplateId(t.id as TemplateId)}
                className={`rounded-xl border px-2.5 py-2 text-xs font-semibold transition-colors ${
                  templateId === t.id
                    ? 'border-amber-500 bg-amber-500/15 text-amber-500'
                    : 'border-border-subtle bg-bg-primary text-text-secondary'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="flex items-center justify-between gap-3 text-xs">
            <label className="flex items-center gap-2 text-text-secondary">
              ATS Accent
              <select
                value={accentColor}
                onChange={(e) => setAccentColor(e.target.value)}
                className="rounded-lg border border-border-subtle bg-bg-primary px-2.5 py-1.5 text-xs text-text-primary"
              >
                <option value="#1e3a8a">Deep Navy</option>
                <option value="#2563eb">Muted Blue</option>
                <option value="#334155">Slate</option>
                <option value="#111827">Classic Black</option>
              </select>
            </label>
            <select
              value={fontFamily}
              onChange={(e) => setFontFamily(e.target.value as any)}
              className="rounded-lg border border-border-subtle bg-bg-primary px-2.5 py-1.5 text-xs text-text-primary"
            >
              <option value="Inter">Inter (Sans)</option>
              <option value="Plus Jakarta Sans">Plus Jakarta Sans</option>
              <option value="Georgia">Georgia (Serif)</option>
            </select>
          </div>

          {/* Step Tabs */}
          <div className="flex flex-wrap gap-1.5 border-b border-border-subtle pb-3">
            {[
              { id: 'contact', label: 'Contact & Edu' },
              { id: 'experience', label: 'Experience' },
              { id: 'projects', label: 'Projects' },
              { id: 'skills', label: 'Skills & Extras' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStep(tab.id as any)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                  step === tab.id ? 'bg-amber-500 text-zinc-950' : 'bg-bg-subtle text-text-secondary'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {step === 'contact' && (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <input
                  value={data.contact.fullName}
                  onChange={(e) => setData((p) => ({ ...p, contact: { ...p.contact, fullName: e.target.value } }))}
                  placeholder="Full Name"
                  className="rounded-xl border border-border-subtle bg-bg-primary px-3 py-2 text-xs text-text-primary"
                />
                <input
                  value={data.contact.email}
                  onChange={(e) => setData((p) => ({ ...p, contact: { ...p.contact, email: e.target.value } }))}
                  placeholder="Email"
                  className="rounded-xl border border-border-subtle bg-bg-primary px-3 py-2 text-xs text-text-primary"
                />
                <input
                  value={data.contact.phone}
                  onChange={(e) => setData((p) => ({ ...p, contact: { ...p.contact, phone: e.target.value } }))}
                  placeholder="Phone"
                  className="rounded-xl border border-border-subtle bg-bg-primary px-3 py-2 text-xs text-text-primary"
                />
                <input
                  value={data.contact.location}
                  onChange={(e) => setData((p) => ({ ...p, contact: { ...p.contact, location: e.target.value } }))}
                  placeholder="Location"
                  className="rounded-xl border border-border-subtle bg-bg-primary px-3 py-2 text-xs text-text-primary"
                />
                <input
                  value={data.contact.linkedin}
                  onChange={(e) => setData((p) => ({ ...p, contact: { ...p.contact, linkedin: e.target.value } }))}
                  placeholder="LinkedIn"
                  className="rounded-xl border border-border-subtle bg-bg-primary px-3 py-2 text-xs text-text-primary"
                />
                <input
                  value={data.contact.github}
                  onChange={(e) => setData((p) => ({ ...p, contact: { ...p.contact, github: e.target.value } }))}
                  placeholder="GitHub"
                  className="rounded-xl border border-border-subtle bg-bg-primary px-3 py-2 text-xs text-text-primary"
                />
              </div>
              <textarea
                rows={3}
                value={data.summary}
                onChange={(e) => setData((p) => ({ ...p, summary: e.target.value }))}
                placeholder="Professional Summary"
                className="w-full rounded-xl border border-border-subtle bg-bg-primary px-3 py-2 text-xs text-text-primary"
              />
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-text-secondary">Education</span>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() =>
                      setData((p) => ({
                        ...p,
                        education: [...p.education, { id: String(Date.now()), school: '', degree: '', year: '', gpa: '' }],
                      }))
                    }
                  >
                    <Plus className="h-3.5 w-3.5" /> Add
                  </Button>
                </div>
                {data.education.map((ed, idx) => (
                  <div key={ed.id} className="rounded-xl border border-border-subtle p-3 space-y-2 bg-bg-primary/50">
                    <div className="flex justify-between items-center">
                      <span className="text-[11px] text-text-muted">Entry #{idx + 1}</span>
                      <button
                        type="button"
                        onClick={() => setData((p) => ({ ...p, education: p.education.filter((x) => x.id !== ed.id) }))}
                        className="text-rose-500"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <input
                      value={ed.school}
                      onChange={(e) =>
                        setData((p) => ({
                          ...p,
                          education: p.education.map((x) => (x.id === ed.id ? { ...x, school: e.target.value } : x)),
                        }))
                      }
                      placeholder="University / School"
                      className="w-full rounded-lg border border-border-subtle bg-bg-primary px-2.5 py-1.5 text-xs"
                    />
                    <div className="grid grid-cols-3 gap-2">
                      <input
                        value={ed.degree}
                        onChange={(e) =>
                          setData((p) => ({
                            ...p,
                            education: p.education.map((x) => (x.id === ed.id ? { ...x, degree: e.target.value } : x)),
                          }))
                        }
                        placeholder="Degree"
                        className="col-span-1 rounded-lg border border-border-subtle bg-bg-primary px-2 py-1.5 text-xs"
                      />
                      <input
                        value={ed.year}
                        onChange={(e) =>
                          setData((p) => ({
                            ...p,
                            education: p.education.map((x) => (x.id === ed.id ? { ...x, year: e.target.value } : x)),
                          }))
                        }
                        placeholder="Year"
                        className="rounded-lg border border-border-subtle bg-bg-primary px-2 py-1.5 text-xs"
                      />
                      <input
                        value={ed.gpa}
                        onChange={(e) =>
                          setData((p) => ({
                            ...p,
                            education: p.education.map((x) => (x.id === ed.id ? { ...x, gpa: e.target.value } : x)),
                          }))
                        }
                        placeholder="GPA"
                        className="rounded-lg border border-border-subtle bg-bg-primary px-2 py-1.5 text-xs"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {step === 'experience' && (
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-xs font-semibold text-text-secondary">Work &amp; Internships</span>
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={() =>
                    setData((p) => ({
                      ...p,
                      experience: [...p.experience, { id: String(Date.now()), company: '', role: '', duration: '', bullets: '' }],
                    }))
                  }
                >
                  <Plus className="h-3.5 w-3.5" /> Add Experience
                </Button>
              </div>
              {data.experience.map((ex, idx) => (
                <div key={ex.id} className="rounded-xl border border-border-subtle p-3 space-y-2 bg-bg-primary/50">
                  <div className="flex justify-between items-center">
                    <span className="text-[11px] text-text-muted">Role #{idx + 1}</span>
                    <div className="flex items-center gap-1.5">
                      <button type="button" onClick={() => setData((p) => ({ ...p, experience: moveItem(p.experience, idx, -1) }))}>
                        <ArrowUp className="h-3.5 w-3.5 text-text-muted" />
                      </button>
                      <button type="button" onClick={() => setData((p) => ({ ...p, experience: moveItem(p.experience, idx, 1) }))}>
                        <ArrowDown className="h-3.5 w-3.5 text-text-muted" />
                      </button>
                      <button type="button" onClick={() => setData((p) => ({ ...p, experience: p.experience.filter((x) => x.id !== ex.id) }))}>
                        <Trash2 className="h-3.5 w-3.5 text-rose-500" />
                      </button>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      value={ex.company}
                      onChange={(e) => setData((p) => ({ ...p, experience: p.experience.map((x) => (x.id === ex.id ? { ...x, company: e.target.value } : x)) }))}
                      placeholder="Company"
                      className="rounded-lg border border-border-subtle bg-bg-primary px-2.5 py-1.5 text-xs"
                    />
                    <input
                      value={ex.role}
                      onChange={(e) => setData((p) => ({ ...p, experience: p.experience.map((x) => (x.id === ex.id ? { ...x, role: e.target.value } : x)) }))}
                      placeholder="Role"
                      className="rounded-lg border border-border-subtle bg-bg-primary px-2.5 py-1.5 text-xs"
                    />
                  </div>
                  <input
                    value={ex.duration}
                    onChange={(e) => setData((p) => ({ ...p, experience: p.experience.map((x) => (x.id === ex.id ? { ...x, duration: e.target.value } : x)) }))}
                    placeholder="Duration (e.g. May 2025 – Jul 2025)"
                    className="w-full rounded-lg border border-border-subtle bg-bg-primary px-2.5 py-1.5 text-xs"
                  />
                  <textarea
                    rows={3}
                    value={ex.bullets}
                    onChange={(e) => setData((p) => ({ ...p, experience: p.experience.map((x) => (x.id === ex.id ? { ...x, bullets: e.target.value } : x)) }))}
                    placeholder="Achievement bullets (one per line)"
                    className="w-full rounded-lg border border-border-subtle bg-bg-primary px-2.5 py-1.5 text-xs"
                  />
                </div>
              ))}
            </div>
          )}

          {step === 'projects' && (
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-xs font-semibold text-text-secondary">Technical Projects</span>
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={() =>
                    setData((p) => ({
                      ...p,
                      projects: [...p.projects, { id: String(Date.now()), name: '', tech: '', link: '', bullets: '' }],
                    }))
                  }
                >
                  <Plus className="h-3.5 w-3.5" /> Add Project
                </Button>
              </div>
              {data.projects.map((pr, idx) => (
                <div key={pr.id} className="rounded-xl border border-border-subtle p-3 space-y-2 bg-bg-primary/50">
                  <div className="flex justify-between items-center">
                    <span className="text-[11px] text-text-muted">Project #{idx + 1}</span>
                    <div className="flex items-center gap-1.5">
                      <button type="button" onClick={() => setData((p) => ({ ...p, projects: moveItem(p.projects, idx, -1) }))}>
                        <ArrowUp className="h-3.5 w-3.5 text-text-muted" />
                      </button>
                      <button type="button" onClick={() => setData((p) => ({ ...p, projects: moveItem(p.projects, idx, 1) }))}>
                        <ArrowDown className="h-3.5 w-3.5 text-text-muted" />
                      </button>
                      <button type="button" onClick={() => setData((p) => ({ ...p, projects: p.projects.filter((x) => x.id !== pr.id) }))}>
                        <Trash2 className="h-3.5 w-3.5 text-rose-500" />
                      </button>
                    </div>
                  </div>
                  <input
                    value={pr.name}
                    onChange={(e) => setData((p) => ({ ...p, projects: p.projects.map((x) => (x.id === pr.id ? { ...x, name: e.target.value } : x)) }))}
                    placeholder="Project Name"
                    className="w-full rounded-lg border border-border-subtle bg-bg-primary px-2.5 py-1.5 text-xs"
                  />
                  <input
                    value={pr.tech}
                    onChange={(e) => setData((p) => ({ ...p, projects: p.projects.map((x) => (x.id === pr.id ? { ...x, tech: e.target.value } : x)) }))}
                    placeholder="Tech Stack"
                    className="w-full rounded-lg border border-border-subtle bg-bg-primary px-2.5 py-1.5 text-xs"
                  />
                  <textarea
                    rows={3}
                    value={pr.bullets}
                    onChange={(e) => setData((p) => ({ ...p, projects: p.projects.map((x) => (x.id === pr.id ? { ...x, bullets: e.target.value } : x)) }))}
                    placeholder="Project bullets"
                    className="w-full rounded-lg border border-border-subtle bg-bg-primary px-2.5 py-1.5 text-xs"
                  />
                </div>
              ))}
            </div>
          )}

          {step === 'skills' && (
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-text-secondary mb-1.5">Skills</label>
                <div className="flex gap-2 mb-2">
                  <input
                    value={skillInput}
                    onChange={(e) => setSkillInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && skillInput.trim()) {
                        e.preventDefault();
                        setData((p) => ({ ...p, skills: [...p.skills, skillInput.trim()] }));
                        setSkillInput('');
                      }
                    }}
                    placeholder="Add skill..."
                    className="flex-1 rounded-xl border border-border-subtle bg-bg-primary px-3 py-2 text-xs"
                  />
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    onClick={() => {
                      if (!skillInput.trim()) return;
                      setData((p) => ({ ...p, skills: [...p.skills, skillInput.trim()] }));
                      setSkillInput('');
                    }}
                  >
                    Add
                  </Button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {data.skills.map((s, i) => (
                    <span key={i} className="inline-flex items-center gap-1 rounded-full bg-bg-subtle px-2.5 py-1 text-xs">
                      {s}
                      <button type="button" onClick={() => setData((p) => ({ ...p, skills: p.skills.filter((_, idx) => idx !== i) }))}>
                        ×
                      </button>
                    </span>
                  ))}
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-text-secondary mb-1.5">Certifications (one per line)</label>
                <textarea
                  rows={2}
                  value={data.certifications.join('\n')}
                  onChange={(e) => setData((p) => ({ ...p, certifications: e.target.value.split('\n').filter(Boolean) }))}
                  className="w-full rounded-xl border border-border-subtle bg-bg-primary px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-text-secondary mb-1.5">Achievements (one per line)</label>
                <textarea
                  rows={2}
                  value={data.achievements.join('\n')}
                  onChange={(e) => setData((p) => ({ ...p, achievements: e.target.value.split('\n').filter(Boolean) }))}
                  className="w-full rounded-xl border border-border-subtle bg-bg-primary px-3 py-2 text-xs"
                />
              </div>
            </div>
          )}
        </Card>

        {/* Live A4 Resume Preview */}
        <div className="xl:col-span-7 overflow-x-auto">
          <div
            className="print-only-a4 mx-auto bg-white text-zinc-900 shadow-2xl rounded-lg p-8 sm:p-10 min-h-[842px] max-w-[794px] border border-zinc-200"
            style={{ fontFamily }}
          >
            {/* Header */}
            <div
              className={
                templateId === 'classic-executive'
                  ? 'text-center border-b-2 pb-4 mb-5'
                  : 'border-b pb-4 mb-5'
              }
              style={{ borderColor: templateId === 'minimalist-tech' ? '#e4e4e7' : accentColor }}
            >
              <h1
                className="text-2xl font-bold tracking-tight"
                style={{ color: templateId === 'minimalist-tech' ? '#18181b' : accentColor }}
              >
                {data.contact.fullName || 'Your Name'}
              </h1>
              <p className="text-xs text-zinc-600 mt-1.5 flex flex-wrap gap-x-3 gap-y-1 justify-start">
                {[data.contact.email, data.contact.phone, data.contact.location, data.contact.linkedin, data.contact.github]
                  .filter(Boolean)
                  .join('  •  ')}
              </p>
            </div>

            {data.summary && (
              <section className="mb-4">
                <h2 className="text-xs font-bold uppercase tracking-widest mb-1.5" style={{ color: accentColor }}>
                  Summary
                </h2>
                <p className="text-xs leading-relaxed text-zinc-700">{data.summary}</p>
              </section>
            )}

            {data.education.length > 0 && (
              <section className="mb-4">
                <h2 className="text-xs font-bold uppercase tracking-widest mb-1.5" style={{ color: accentColor }}>
                  Education
                </h2>
                {data.education.map((ed) => (
                  <div key={ed.id} className="flex justify-between text-xs mb-1">
                    <div>
                      <span className="font-bold text-zinc-900">{ed.school}</span>
                      {ed.degree && <span className="text-zinc-700"> — {ed.degree}</span>}
                    </div>
                    <span className="text-zinc-600">{[ed.year, ed.gpa].filter(Boolean).join(' | ')}</span>
                  </div>
                ))}
              </section>
            )}

            {data.experience.length > 0 && (
              <section className="mb-4">
                <h2 className="text-xs font-bold uppercase tracking-widest mb-1.5" style={{ color: accentColor }}>
                  Experience
                </h2>
                <div className="space-y-2.5">
                  {data.experience.map((ex) => (
                    <div key={ex.id}>
                      <div className="flex justify-between text-xs font-bold text-zinc-900">
                        <span>{ex.role} — {ex.company}</span>
                        <span className="font-normal text-zinc-600">{ex.duration}</span>
                      </div>
                      <p className="text-xs text-zinc-700 whitespace-pre-line mt-0.5 leading-relaxed">{ex.bullets}</p>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {data.projects.length > 0 && (
              <section className="mb-4">
                <h2 className="text-xs font-bold uppercase tracking-widest mb-1.5" style={{ color: accentColor }}>
                  Projects
                </h2>
                <div className="space-y-2.5">
                  {data.projects.map((pr) => (
                    <div key={pr.id}>
                      <div className="flex justify-between text-xs">
                        <span className="font-bold text-zinc-900">{pr.name}</span>
                        <span className="text-zinc-600 italic">{pr.tech}</span>
                      </div>
                      <p className="text-xs text-zinc-700 whitespace-pre-line mt-0.5 leading-relaxed">{pr.bullets}</p>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {data.skills.length > 0 && (
              <section className="mb-4">
                <h2 className="text-xs font-bold uppercase tracking-widest mb-1.5" style={{ color: accentColor }}>
                  Technical Skills
                </h2>
                <p className="text-xs text-zinc-800">{data.skills.join('  •  ')}</p>
              </section>
            )}

            {(data.certifications.length > 0 || data.achievements.length > 0) && (
              <section>
                <h2 className="text-xs font-bold uppercase tracking-widest mb-1.5" style={{ color: accentColor }}>
                  Certifications &amp; Achievements
                </h2>
                <ul className="list-disc list-inside text-xs text-zinc-700 space-y-0.5">
                  {[...data.certifications, ...data.achievements].map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              </section>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
