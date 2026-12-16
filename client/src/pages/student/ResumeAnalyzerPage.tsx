import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  UploadCloud,
  FileText,
  CheckCircle2,
  AlertTriangle,
  Copy,
  RotateCcw,
  Save,
  Sparkles,
  Download,
  Target,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { supabase } from '@/lib/supabase';
import { apiPostForm } from '@/lib/api';
import type { ResumeAnalysis } from '@/types';
import { Badge, Button, Card, ReadinessRing, SectionHeader } from '@/components/ui/Primitives';

const TARGET_ROLES = [
  'Full Stack Developer',
  'Frontend Developer',
  'Backend Developer',
  'Data Analyst',
  'Data Scientist',
  'DevOps Engineer',
];

const SUPPORTED_EXTENSIONS = ['.pdf', '.doc', '.docx', '.txt'];

function clientFallbackAnalyze(text: string, fileName: string, targetRole: string): ResumeAnalysis {
  const lower = text.toLowerCase();
  const skillsPool = ['React', 'TypeScript', 'JavaScript', 'Node.js', 'Python', 'SQL', 'PostgreSQL', 'Docker', 'Git', 'Tailwind CSS', 'AWS', 'REST APIs'];
  const found = skillsPool.filter((s) => lower.includes(s.toLowerCase()));
  const missing = skillsPool.filter((s) => !found.includes(s)).slice(0, 5);
  const email = text.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/)?.[0] || '';
  const atsScore = Math.min(92, Math.max(48, 45 + found.length * 5 + (email ? 8 : 0)));

  return {
    fileName,
    targetRole,
    atsScore,
    scoreExplanation: `Scored ${atsScore}/100 based on ${found.length} detected technical skills and role alignment for ${targetRole} (local fallback parser).`,
    parsedData: {
      contact: {
        name: text.split('\n')[0]?.slice(0, 50) || 'Candidate',
        email,
        phone: '',
        linkedin: '',
        github: '',
      },
      education: [lower.includes('b.tech') || lower.includes('university') || lower.includes('college') ? 'Detected academic degree' : 'Add degree & graduation year'],
      experience: [lower.includes('intern') || lower.includes('experience') ? 'Detected internship/work section' : 'Add internships or open-source work'],
      projects: [lower.includes('project') ? 'Detected project experience' : 'Add 2–3 quantified projects'],
      technicalSkills: found.length ? found : ['JavaScript', 'Git'],
      softSkills: ['Problem Solving', 'Teamwork'],
      certifications: [lower.includes('certif') ? 'Detected certifications' : 'None detected'],
    },
    sectionScores: {
      contact: email ? 85 : 55,
      skills: Math.min(95, 40 + found.length * 7),
      impact: /\d+%/.test(text) ? 82 : 58,
      roleAlignment: Math.min(92, 45 + found.length * 6),
    },
    missingKeywords: missing,
    weakBullets: ['Replace generic verbs like "Worked on" with measurable impact such as "Built X reducing latency by 30%".'],
    recommendations: [
      { category: 'Keywords', priority: 'high', suggestion: `Add hands-on evidence for: ${missing.slice(0, 3).join(', ')}.` },
      { category: 'Impact', priority: 'medium', suggestion: 'Include 2–3 quantified metrics (%, latency, users) across your top projects.' },
    ],
  };
}

export function ResumeAnalyzerPage() {
  const { user, profile, updateProfile } = useAuth();
  const { toast } = useToast();

  const [targetRole, setTargetRole] = useState(profile?.target_roles?.[0] || 'Full Stack Developer');
  const [jobDescription, setJobDescription] = useState('');
  const [rawText, setRawText] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [progress, setProgress] = useState(0);
  const [analyzing, setAnalyzing] = useState(false);
  const [savingSkills, setSavingSkills] = useState(false);
  const [fileError, setFileError] = useState('');
  const [result, setResult] = useState<ResumeAnalysis | null>(null);

  const validateAndSetFile = (f: File) => {
    setFileError('');
    const lower = f.name.toLowerCase();
    if (!SUPPORTED_EXTENSIONS.some((ext) => lower.endsWith(ext))) {
      setFileError('Unsupported file format. Please upload a PDF, DOC, DOCX, or TXT file.');
      return;
    }
    if (f.size > 8 * 1024 * 1024) {
      setFileError('File exceeds 8 MB limit.');
      return;
    }
    setFile(f);
  };

  const handleAnalyze = async () => {
    if (!file && !rawText.trim()) {
      toast('Please upload a resume file or paste your resume text.', 'warning');
      return;
    }

    setAnalyzing(true);
    setProgress(25);

    try {
      const form = new FormData();
      if (file) form.append('file', file);
      form.append('raw_text', rawText);
      form.append('target_role', targetRole);
      form.append('job_description', jobDescription);

      setProgress(55);
      let analysis: ResumeAnalysis;
      try {
        analysis = await apiPostForm<ResumeAnalysis>('/api/ml/parse-resume', form, true);
        if ((analysis as any).error) throw new Error((analysis as any).error);
      } catch {
        const textToParse = file ? await file.text().catch(() => rawText || file.name) : rawText;
        analysis = clientFallbackAnalyze(textToParse || file?.name || '', file?.name || 'pasted-resume.txt', targetRole);
        toast('ML parser offline — generated analysis using built-in fallback.', 'info');
      }

      setProgress(85);
      setResult(analysis);

      if (user) {
        await supabase.from('resumes').insert({
          user_id: user.id,
          file_name: analysis.fileName || file?.name || 'resume.pdf',
          target_role: targetRole,
          ats_score: analysis.atsScore,
          parsed_data: analysis.parsedData,
          section_scores: analysis.sectionScores,
          recommendations: analysis.recommendations,
          missing_keywords: analysis.missingKeywords,
        });

        await updateProfile({
          resume_summary: {
            lastAtsScore: analysis.atsScore,
            fileName: analysis.fileName || file?.name || 'resume.txt',
            parsedAt: new Date().toISOString(),
            parsedData: analysis.parsedData,
          },
        });
      }

      setProgress(100);
      toast('Resume analyzed & synced with Skill Gap Analysis!', 'success');
    } catch (err: any) {
      toast(err.message || 'Failed to analyze resume', 'error');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleSaveSkills = async () => {
    if (!result) return;
    setSavingSkills(true);
    const merged = Array.from(new Set([...(profile?.skills || []), ...(result.parsedData.technicalSkills || [])]));
    const { error } = await updateProfile({
      skills: merged,
      resume_summary: {
        lastAtsScore: result.atsScore,
        fileName: result.fileName,
        parsedAt: new Date().toISOString(),
        parsedData: result.parsedData,
      },
    });
    setSavingSkills(false);
    if (error) {
      toast(error, 'error');
      return;
    }
    toast(`Saved ${merged.length} skills & resume summary to your profile!`, 'success');
  };

  const copyRecommendations = () => {
    if (!result) return;
    const text = [
      `RozgaarHub ATS Score: ${result.atsScore}/100 (${result.targetRole})`,
      `Missing Keywords: ${result.missingKeywords.join(', ') || 'None'}`,
      ...result.recommendations.map((r) => `- [${r.priority.toUpperCase()}] ${r.category}: ${r.suggestion}`),
    ].join('\n');
    navigator.clipboard.writeText(text);
    toast('Recommendations copied to clipboard!', 'success');
  };

  const loadDemoResume = async () => {
    try {
      const res = await fetch('/demo-resume.txt');
      const txt = await res.text();
      const demoFile = new File([txt], 'demo-resume.txt', { type: 'text/plain' });
      setFile(demoFile);
      setRawText(txt);
      setFileError('');
      toast('Loaded demo-resume.txt! Click "Analyze Resume" to scan it.', 'info');
    } catch {
      toast('Could not load demo resume.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        eyebrow="RESUME INTELLIGENCE"
        title="Resume Analyzer & ATS Checker"
        description="Upload your resume to extract verified skills, get an ATS score, and feed Skill Gap Analysis & Learning Roadmap."
        actions={
          <div className="flex flex-wrap gap-2">
            <a href="/demo-resume.txt" download="demo-resume.txt">
              <Button variant="secondary" size="sm">
                <Download className="h-4 w-4" /> Download Demo (.txt)
              </Button>
            </a>
            <Button variant="secondary" size="sm" onClick={loadDemoResume}>
              <FileText className="h-4 w-4" /> Load Demo Resume
            </Button>
            {result && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setResult(null);
                  setFile(null);
                  setRawText('');
                  setProgress(0);
                }}
              >
                <RotateCcw className="h-4 w-4" /> New Scan
              </Button>
            )}
          </div>
        }
      />

      <div className="grid lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2 space-y-4">
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragActive(true);
            }}
            onDragLeave={() => setDragActive(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragActive(false);
              const dropped = e.dataTransfer.files?.[0];
              if (dropped) validateAndSetFile(dropped);
            }}
            className={`rounded-2xl border-2 border-dashed p-8 text-center transition-colors ${
              dragActive ? 'border-amber-500 bg-amber-500/10' : 'border-border-strong bg-bg-primary/60'
            }`}
          >
            <UploadCloud className="h-10 w-10 text-amber-500 mx-auto mb-3" />
            <p className="text-sm font-semibold text-text-primary">
              {file ? file.name : 'Drag & drop your resume here'}
            </p>
            <p className="text-xs text-text-muted mt-1 mb-4">Supports PDF, DOC, DOCX, or TXT (max 8 MB)</p>
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-amber-500 px-4 py-2 text-xs font-semibold text-zinc-950 hover:bg-amber-400">
              <span>Choose File</span>
              <input
                type="file"
                accept=".pdf,.doc,.docx,.txt"
                className="hidden"
                onChange={(e) => {
                  const chosen = e.target.files?.[0];
                  if (chosen) validateAndSetFile(chosen);
                }}
              />
            </label>
            {fileError && <p className="mt-3 text-xs text-rose-500 font-medium">{fileError}</p>}
          </div>

          <div>
            <label className="block text-xs font-medium text-text-secondary mb-1.5">
              Or paste resume text directly
            </label>
            <textarea
              rows={4}
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
              placeholder="Paste your resume summary, skills, projects, and experience..."
              className="w-full rounded-xl border border-border-subtle bg-bg-primary px-3.5 py-2.5 text-sm text-text-primary focus:border-amber-500 focus:outline-none"
            />
          </div>
        </Card>

        <Card className="space-y-4">
          <h2 className="font-display text-base font-bold text-text-primary">Target Optimization</h2>
          <div>
            <label className="block text-xs font-medium text-text-secondary mb-1.5">Target Role</label>
            <select
              value={targetRole}
              onChange={(e) => setTargetRole(e.target.value)}
              className="w-full rounded-xl border border-border-subtle bg-bg-primary px-3 py-2.5 text-sm text-text-primary focus:border-amber-500 focus:outline-none"
            >
              {TARGET_ROLES.map((r) => (
                <option key={r} value={r}>{r}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-text-secondary mb-1.5">
              Job Description (optional)
            </label>
            <textarea
              rows={4}
              value={jobDescription}
              onChange={(e) => setJobDescription(e.target.value)}
              placeholder="Paste a JD to check exact keyword match..."
              className="w-full rounded-xl border border-border-subtle bg-bg-primary px-3 py-2 text-sm text-text-primary focus:border-amber-500 focus:outline-none"
            />
          </div>

          {analyzing && (
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs text-text-muted">
                <span>Scanning resume...</span>
                <span>{progress}%</span>
              </div>
              <div className="h-2 rounded-full bg-bg-subtle overflow-hidden">
                <div className="h-full bg-amber-500 transition-all" style={{ width: `${progress}%` }} />
              </div>
            </div>
          )}

          <Button variant="primary" loading={analyzing} onClick={handleAnalyze} className="w-full">
            <Sparkles className="h-4 w-4" /> Analyze Resume
          </Button>
        </Card>
      </div>

      {result && (
        <div className="space-y-6">
          <div className="grid lg:grid-cols-3 gap-6">
            <Card glow className="flex flex-col items-center text-center justify-center">
              <ReadinessRing score={result.atsScore} label="ATS Score" />
              <p className="text-xs text-text-secondary mt-4 leading-relaxed">{result.scoreExplanation}</p>
              <div className="flex flex-wrap justify-center gap-2 mt-4">
                <Button variant="primary" size="sm" loading={savingSkills} onClick={handleSaveSkills}>
                  <Save className="h-3.5 w-3.5" /> Save Skills to Profile
                </Button>
                <Link to="/student/skill-gap">
                  <Button variant="secondary" size="sm">
                    <Target className="h-3.5 w-3.5" /> Skill Gap Analysis
                  </Button>
                </Link>
                <Button variant="ghost" size="sm" onClick={copyRecommendations}>
                  <Copy className="h-3.5 w-3.5" /> Copy Tips
                </Button>
              </div>
            </Card>

            <Card className="lg:col-span-2 space-y-4">
              <h2 className="font-display text-lg font-bold text-text-primary">Section-Level Scores</h2>
              <div className="grid sm:grid-cols-2 gap-4">
                {[
                  { label: 'Contact & Links', val: result.sectionScores.contact },
                  { label: 'Technical Skills Density', val: result.sectionScores.skills },
                  { label: 'Quantified Impact', val: result.sectionScores.impact },
                  { label: 'Role Alignment', val: result.sectionScores.roleAlignment },
                ].map((sec) => (
                  <div key={sec.label} className="rounded-xl border border-border-subtle bg-bg-elevated p-4 space-y-2">
                    <div className="flex justify-between text-xs font-semibold">
                      <span className="text-text-secondary">{sec.label}</span>
                      <span className="text-amber-500">{sec.val}%</span>
                    </div>
                    <div className="h-2 rounded-full bg-bg-subtle overflow-hidden">
                      <div
                        className={`h-full ${sec.val >= 75 ? 'bg-emerald-500' : sec.val >= 55 ? 'bg-amber-500' : 'bg-rose-500'}`}
                        style={{ width: `${sec.val}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-text-muted mb-2">Missing Keywords</p>
                <div className="flex flex-wrap gap-1.5">
                  {result.missingKeywords.length > 0 ? (
                    result.missingKeywords.map((kw) => <Badge key={kw} variant="red">{kw}</Badge>)
                  ) : (
                    <Badge variant="green">All core keywords present!</Badge>
                  )}
                </div>
              </div>
            </Card>
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            <Card className="space-y-3">
              <h3 className="font-display text-base font-bold text-text-primary flex items-center gap-2">
                <FileText className="h-4 w-4 text-amber-500" /> Extracted Profile Data
              </h3>
              <div className="text-xs space-y-2 text-text-secondary">
                <p><strong className="text-text-primary">Candidate:</strong> {result.parsedData.contact.name || '—'}</p>
                <p><strong className="text-text-primary">Email:</strong> {result.parsedData.contact.email || 'Not detected'}</p>
                <p><strong className="text-text-primary">Education:</strong> {result.parsedData.education.join(', ')}</p>
                <p><strong className="text-text-primary">Experience:</strong> {result.parsedData.experience.join(', ')}</p>
                <p><strong className="text-text-primary">Projects:</strong> {result.parsedData.projects.join(', ')}</p>
              </div>
              <div className="pt-2">
                <p className="text-xs font-semibold text-text-muted mb-1.5">Detected Technical Skills</p>
                <div className="flex flex-wrap gap-1.5">
                  {result.parsedData.technicalSkills.map((s) => (
                    <Badge key={s} variant="green">{s}</Badge>
                  ))}
                </div>
              </div>
            </Card>

            <Card className="space-y-3">
              <h3 className="font-display text-base font-bold text-text-primary flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-amber-500" /> Actionable Recommendations
              </h3>
              <div className="space-y-2.5">
                {result.recommendations.map((rec, i) => (
                  <div key={i} className="rounded-xl border border-border-subtle bg-bg-elevated p-3 text-xs space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-text-primary">{rec.category}</span>
                      <Badge variant={rec.priority === 'high' ? 'red' : rec.priority === 'medium' ? 'amber' : 'blue'}>
                        {rec.priority}
                      </Badge>
                    </div>
                    <p className="text-text-secondary">{rec.suggestion}</p>
                  </div>
                ))}
                {result.weakBullets.map((wb, i) => (
                  <div key={i} className="rounded-xl border border-amber-500/25 bg-amber-500/5 p-3 text-xs text-text-secondary flex items-start gap-2">
                    <CheckCircle2 className="h-4 w-4 text-amber-500 shrink-0 mt-0.5" />
                    <span>{wb}</span>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}
