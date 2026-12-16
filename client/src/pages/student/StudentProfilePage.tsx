import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Save,
  Plus,
  X,
  CheckCircle2,
  Camera,
  Trash2,
  ExternalLink,
  Flame,
  Trophy,
  Code2,
  Award,
  Edit3,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { supabase } from '@/lib/supabase';
import { apiGet } from '@/lib/api';
import type { LeetCodeStats } from '@/types';
import { Badge, Button, Card, SectionHeader } from '@/components/ui/Primitives';
import { ContributionHeatmap } from '@/components/leetcode/LeetCodeWidgets';

const ROLE_OPTIONS = [
  'Full Stack Developer',
  'Frontend Developer',
  'Backend Developer',
  'Software Engineer',
  'Data Analyst',
  'Data Scientist',
  'DevOps Engineer',
  'Cloud Engineer',
  'UI/UX Designer',
  'Cybersecurity Analyst',
  'Mobile Developer',
];

export function StudentProfilePage() {
  const { user, profile, updateProfile } = useAuth();
  const { toast } = useToast();

  const [fullName, setFullName] = useState('');
  const [bio, setBio] = useState('');
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [college, setCollege] = useState('');
  const [department, setDepartment] = useState('');
  const [graduationYear, setGraduationYear] = useState('2026');
  const [cgpa, setCgpa] = useState('');
  const [careerGoals, setCareerGoals] = useState('');
  const [leetcodeUsername, setLeetcodeUsername] = useState('');
  const [githubUsername, setGithubUsername] = useState('');
  const [linkedinUrl, setLinkedinUrl] = useState('');
  const [portfolioUrl, setPortfolioUrl] = useState('');
  const [targetRoles, setTargetRoles] = useState<string[]>([]);
  const [skills, setSkills] = useState<string[]>([]);
  const [skillInput, setSkillInput] = useState('');
  const [saving, setSaving] = useState(false);
  const [lc, setLc] = useState<LeetCodeStats | null>(null);

  useEffect(() => {
    if (!profile) return;
    setFullName(profile.full_name || '');
    setBio(profile.bio || '');
    setAvatarUrl(profile.avatar_url || null);
    setCollege(profile.college || '');
    setDepartment(profile.department || '');
    setGraduationYear(String(profile.graduation_year || 2026));
    setCgpa(profile.cgpa ? String(profile.cgpa) : '');
    setCareerGoals(profile.career_goals || '');
    setLeetcodeUsername(profile.leetcode_username || '');
    setGithubUsername(profile.github_username || '');
    setLinkedinUrl(profile.linkedin_url || '');
    setPortfolioUrl(profile.portfolio_url || '');
    setTargetRoles(profile.target_roles || ['Full Stack Developer']);
    setSkills(profile.skills || []);

    if (profile.leetcode_username) {
      apiGet<LeetCodeStats>(`/api/leetcode/${encodeURIComponent(profile.leetcode_username)}`)
        .then(setLc)
        .catch(() => {});
    }
  }, [profile]);

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;
    if (file.size > 2 * 1024 * 1024) {
      toast('Avatar image must be under 2 MB.', 'warning');
      return;
    }

    // Try Supabase Storage 'avatars' bucket if configured, otherwise graceful data-URL fallback
    try {
      const ext = file.name.split('.').pop() || 'png';
      const path = `${user.id}/avatar.${ext}`;
      const { error: uploadErr } = await supabase.storage.from('avatars').upload(path, file, { upsert: true });
      if (!uploadErr) {
        const { data: pub } = supabase.storage.from('avatars').getPublicUrl(path);
        if (pub?.publicUrl) {
          setAvatarUrl(pub.publicUrl);
          await updateProfile({ avatar_url: pub.publicUrl });
          toast('Profile photo updated!', 'success');
          return;
        }
      }
    } catch {
      // Storage bucket not configured — use graceful local data-URL fallback
    }

    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = String(reader.result || '');
      setAvatarUrl(dataUrl);
      await updateProfile({ avatar_url: dataUrl });
      toast('Profile photo updated (saved to profile)!', 'success');
    };
    reader.readAsDataURL(file);
  };

  const removeAvatar = async () => {
    setAvatarUrl(null);
    await updateProfile({ avatar_url: null });
    toast('Profile photo removed.', 'info');
  };

  const addSkill = () => {
    const clean = skillInput.trim();
    if (!clean) return;
    if (!skills.some((s) => s.toLowerCase() === clean.toLowerCase())) {
      setSkills((prev) => [...prev, clean]);
    }
    setSkillInput('');
  };

  const toggleRole = (role: string) => {
    setTargetRoles((prev) =>
      prev.includes(role) ? prev.filter((r) => r !== role) : [...prev, role]
    );
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const { error } = await updateProfile({
      full_name: fullName.trim(),
      bio: bio.trim() || null,
      avatar_url: avatarUrl,
      college: college.trim(),
      department: department.trim(),
      graduation_year: Number(graduationYear) || 2026,
      cgpa: cgpa ? Number(cgpa) : null,
      career_goals: careerGoals.trim(),
      leetcode_username: leetcodeUsername.trim() || null,
      github_username: githubUsername.trim() || null,
      linkedin_url: linkedinUrl.trim() || null,
      portfolio_url: portfolioUrl.trim() || null,
      target_roles: targetRoles,
      skills,
    });
    setSaving(false);
    if (error) {
      toast(error, 'error');
      return;
    }
    toast('Profile saved successfully!', 'success');
  };

  const headline = targetRoles[0] ? `Aspiring ${targetRoles[0]}` : 'Placement-Ready Candidate';

  return (
    <div className="space-y-6">
      <SectionHeader
        eyebrow="STUDENT PROFILE"
        title="Academic & Career Identity"
        description="Manage your profile photo, academic credentials, target roles, verified skills, and coding consistency."
        actions={
          <Badge variant="amber">
            <CheckCircle2 className="h-3.5 w-3.5" /> {profile?.profile_completeness ?? 35}% Complete
          </Badge>
        }
      />

      {/* Profile Hero Card */}
      <Card glow className="p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex flex-col sm:flex-row sm:items-center gap-5">
            <div className="relative group shrink-0">
              {avatarUrl ? (
                <img
                  src={avatarUrl}
                  alt={fullName}
                  className="h-20 w-20 rounded-2xl object-cover border-2 border-amber-500/40"
                />
              ) : (
                <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-amber-500/15 border-2 border-amber-500/35 font-display text-3xl font-extrabold text-amber-500">
                  {(fullName || 'S').charAt(0).toUpperCase()}
                </div>
              )}
              <div className="mt-2 flex items-center gap-1.5">
                <label className="inline-flex items-center gap-1 rounded-lg border border-border-subtle bg-bg-elevated px-2 py-1 text-[11px] font-medium text-text-secondary hover:text-amber-500 cursor-pointer">
                  <Camera className="h-3 w-3" /> Change
                  <input type="file" accept="image/*" className="hidden" onChange={handleAvatarUpload} />
                </label>
                {avatarUrl && (
                  <button
                    type="button"
                    onClick={removeAvatar}
                    className="rounded-lg border border-border-subtle bg-bg-elevated p-1 text-text-muted hover:text-rose-400"
                    title="Remove photo"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                )}
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-display text-2xl font-bold text-text-primary">{fullName || 'Student'}</h2>
                <Badge variant="amber">{headline}</Badge>
              </div>
              <p className="text-xs text-text-secondary">
                {[college, department, graduationYear ? `Class of ${graduationYear}` : null].filter(Boolean).join(' • ') || 'Add your college & department below'}
              </p>
              {bio && <p className="text-xs text-text-muted max-w-xl leading-relaxed">{bio}</p>}
              <div className="flex flex-wrap gap-2 pt-1">
                {leetcodeUsername && (
                  <a
                    href={`https://leetcode.com/u/${leetcodeUsername}/`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-xs text-amber-500 hover:underline"
                  >
                    LeetCode <ExternalLink className="h-3 w-3" />
                  </a>
                )}
                {githubUsername && (
                  <a
                    href={`https://github.com/${githubUsername}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-xs text-text-secondary hover:text-amber-500"
                  >
                    GitHub <ExternalLink className="h-3 w-3" />
                  </a>
                )}
                {linkedinUrl && (
                  <a
                    href={linkedinUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-xs text-text-secondary hover:text-amber-500"
                  >
                    LinkedIn <ExternalLink className="h-3 w-3" />
                  </a>
                )}
                {portfolioUrl && (
                  <a
                    href={portfolioUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-xs text-text-secondary hover:text-amber-500"
                  >
                    Portfolio <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>
            </div>
          </div>

          <a href="#profile-edit-form">
            <Button variant="secondary" size="sm">
              <Edit3 className="h-3.5 w-3.5" /> Edit Profile
            </Button>
          </a>
        </div>
      </Card>

      <form id="profile-edit-form" onSubmit={handleSave} className="space-y-6">
        <Card className="space-y-4">
          <h2 className="font-display text-lg font-bold text-text-primary">Personal &amp; Academic Details</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-text-secondary mb-1.5">Full Name</label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full rounded-xl border border-border-subtle bg-bg-primary px-3.5 py-2.5 text-sm text-text-primary focus:border-amber-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-text-secondary mb-1.5">College / University</label>
              <input
                type="text"
                value={college}
                onChange={(e) => setCollege(e.target.value)}
                className="w-full rounded-xl border border-border-subtle bg-bg-primary px-3.5 py-2.5 text-sm text-text-primary focus:border-amber-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-text-secondary mb-1.5">Branch / Department</label>
              <input
                type="text"
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className="w-full rounded-xl border border-border-subtle bg-bg-primary px-3.5 py-2.5 text-sm text-text-primary focus:border-amber-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-text-secondary mb-1.5">Graduation Year</label>
              <input
                type="number"
                value={graduationYear}
                onChange={(e) => setGraduationYear(e.target.value)}
                className="w-full rounded-xl border border-border-subtle bg-bg-primary px-3.5 py-2.5 text-sm text-text-primary focus:border-amber-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-text-secondary mb-1.5">CGPA (optional)</label>
              <input
                type="number"
                step="0.01"
                max="10"
                min="0"
                value={cgpa}
                onChange={(e) => setCgpa(e.target.value)}
                placeholder="8.45"
                className="w-full rounded-xl border border-border-subtle bg-bg-primary px-3.5 py-2.5 text-sm text-text-primary focus:border-amber-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-text-secondary mb-1.5">Personal Summary / About</label>
            <textarea
              rows={2}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Write a concise 2-sentence introduction about your engineering interests and strengths..."
              className="w-full rounded-xl border border-border-subtle bg-bg-primary px-3.5 py-2.5 text-sm text-text-primary focus:border-amber-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-text-secondary mb-1.5">Career Goals</label>
            <textarea
              rows={2}
              value={careerGoals}
              onChange={(e) => setCareerGoals(e.target.value)}
              placeholder="Describe your target companies, domain interests, and 6-month placement goals..."
              className="w-full rounded-xl border border-border-subtle bg-bg-primary px-3.5 py-2.5 text-sm text-text-primary focus:border-amber-500 focus:outline-none"
            />
          </div>
        </Card>

        <Card className="space-y-4">
          <h2 className="font-display text-lg font-bold text-text-primary">Target Roles &amp; Skills</h2>
          <div>
            <p className="text-xs font-medium text-text-secondary mb-2">Target Roles</p>
            <div className="flex flex-wrap gap-2">
              {ROLE_OPTIONS.map((r) => {
                const active = targetRoles.includes(r);
                return (
                  <button
                    key={r}
                    type="button"
                    onClick={() => toggleRole(r)}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-medium border transition-colors ${
                      active
                        ? 'bg-amber-500 text-zinc-950 border-amber-500 font-semibold'
                        : 'bg-bg-primary text-text-secondary border-border-subtle hover:border-amber-500/40'
                    }`}
                  >
                    {r}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <p className="text-xs font-medium text-text-secondary mb-2">Skills</p>
            <div className="flex gap-2 mb-3">
              <input
                type="text"
                value={skillInput}
                onChange={(e) => setSkillInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addSkill())}
                placeholder="Add a skill (e.g. React, PostgreSQL, Docker)..."
                className="flex-1 rounded-xl border border-border-subtle bg-bg-primary px-3.5 py-2 text-sm text-text-primary focus:border-amber-500 focus:outline-none"
              />
              <Button type="button" variant="secondary" onClick={addSkill}>
                <Plus className="h-4 w-4" /> Add
              </Button>
            </div>
            <div className="flex flex-wrap gap-2">
              {skills.map((s) => (
                <span
                  key={s}
                  className="inline-flex items-center gap-1.5 rounded-full border border-border-strong bg-bg-subtle px-3 py-1 text-xs font-medium text-text-primary"
                >
                  {s}
                  <button
                    type="button"
                    onClick={() => setSkills((prev) => prev.filter((item) => item !== s))}
                    className="text-text-muted hover:text-rose-500"
                    aria-label={`Remove ${s}`}
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </span>
              ))}
              {skills.length === 0 && <p className="text-xs text-text-muted">No skills added yet.</p>}
            </div>
          </div>
        </Card>

        <Card className="space-y-4">
          <h2 className="font-display text-lg font-bold text-text-primary">Coding &amp; Portfolio Links</h2>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-text-secondary mb-1.5">LeetCode Username</label>
              <input
                type="text"
                value={leetcodeUsername}
                onChange={(e) => setLeetcodeUsername(e.target.value)}
                placeholder="username"
                className="w-full rounded-xl border border-border-subtle bg-bg-primary px-3.5 py-2.5 text-sm text-text-primary focus:border-amber-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-text-secondary mb-1.5">GitHub Username</label>
              <input
                type="text"
                value={githubUsername}
                onChange={(e) => setGithubUsername(e.target.value)}
                placeholder="username"
                className="w-full rounded-xl border border-border-subtle bg-bg-primary px-3.5 py-2.5 text-sm text-text-primary focus:border-amber-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-text-secondary mb-1.5">LinkedIn URL</label>
              <input
                type="url"
                value={linkedinUrl}
                onChange={(e) => setLinkedinUrl(e.target.value)}
                placeholder="https://linkedin.com/in/..."
                className="w-full rounded-xl border border-border-subtle bg-bg-primary px-3.5 py-2.5 text-sm text-text-primary focus:border-amber-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-text-secondary mb-1.5">Portfolio URL</label>
              <input
                type="url"
                value={portfolioUrl}
                onChange={(e) => setPortfolioUrl(e.target.value)}
                placeholder="https://yourportfolio.dev"
                className="w-full rounded-xl border border-border-subtle bg-bg-primary px-3.5 py-2.5 text-sm text-text-primary focus:border-amber-500 focus:outline-none"
              />
            </div>
          </div>
        </Card>

        <div className="flex justify-end">
          <Button type="submit" variant="primary" loading={saving}>
            <Save className="h-4 w-4" /> Save Profile
          </Button>
        </div>
      </form>

      {/* Consistency & Achievements Section */}
      <Card className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-bold text-text-primary">Consistency &amp; Achievements</h2>
            <p className="text-xs text-text-muted">Live coding streaks, badges, and RozgaarHub milestones</p>
          </div>
          <Link to="/student/coding-profiles">
            <Button variant="secondary" size="sm">
              Open Coding Profiles <ExternalLink className="h-3.5 w-3.5" />
            </Button>
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="rounded-xl border border-border-subtle bg-bg-elevated p-3.5">
            <p className="text-[11px] text-text-muted flex items-center gap-1"><Flame className="h-3.5 w-3.5 text-amber-500" /> Current Streak</p>
            <p className="font-display text-xl font-bold text-text-primary mt-1">{lc ? `${lc.streak}d` : '—'}</p>
          </div>
          <div className="rounded-xl border border-border-subtle bg-bg-elevated p-3.5">
            <p className="text-[11px] text-text-muted flex items-center gap-1"><Trophy className="h-3.5 w-3.5 text-emerald-500" /> Active Days</p>
            <p className="font-display text-xl font-bold text-text-primary mt-1">{lc ? lc.totalActiveDays || 0 : '—'}</p>
          </div>
          <div className="rounded-xl border border-border-subtle bg-bg-elevated p-3.5">
            <p className="text-[11px] text-text-muted flex items-center gap-1"><Code2 className="h-3.5 w-3.5 text-sky-400" /> LeetCode Solved</p>
            <p className="font-display text-xl font-bold text-text-primary mt-1">{lc ? lc.totalSolved : '—'}</p>
          </div>
          <div className="rounded-xl border border-border-subtle bg-bg-elevated p-3.5">
            <p className="text-[11px] text-text-muted flex items-center gap-1"><Award className="h-3.5 w-3.5 text-amber-500" /> Badges</p>
            <p className="font-display text-xl font-bold text-text-primary mt-1">{lc ? lc.badges.length : 0}</p>
          </div>
        </div>

        {lc ? (
          <ContributionHeatmap
            calendar={lc.submissionCalendar}
            streak={lc.streak}
            totalActiveDays={lc.totalActiveDays}
            compact
          />
        ) : (
          <p className="text-xs text-text-muted">
            Link your LeetCode username above and save to display your contribution heatmap and badges here.
          </p>
        )}
      </Card>
    </div>
  );
}
