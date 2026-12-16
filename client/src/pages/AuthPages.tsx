import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { CheckCircle2, GraduationCap, Building2, Loader2, ArrowLeft, Eye, EyeOff, Sun, Moon, AlertCircle } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useTheme } from '@/contexts/ThemeContext';
import { useToast } from '@/contexts/ToastContext';
import { supabase } from '@/lib/supabase';
import { apiGet } from '@/lib/api';
import { Logo } from '@/components/layout/Logo';
import { Button, Card, Eyebrow } from '@/components/ui/Primitives';

function AuthShell({ children, title, subtitle }: { children: React.ReactNode; title: string; subtitle: string }) {
  const { theme, toggleTheme } = useTheme();
  return (
    <div className="min-h-screen bg-bg-primary text-text-primary flex flex-col">
      <header className="h-16 px-4 sm:px-8 flex items-center justify-between border-b border-border-subtle">
        <Logo to="/" />
        <div className="flex items-center gap-3">
          <Link to="/" className="text-xs font-medium text-text-secondary hover:text-amber-500 inline-flex items-center gap-1">
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Home
          </Link>
          <button
            onClick={toggleTheme}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-border-subtle bg-bg-elevated text-text-secondary hover:text-amber-500"
            aria-label="Toggle theme"
          >
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
        </div>
      </header>
      <main className="flex-1 flex items-center justify-center p-4 sm:p-8 relative overflow-hidden">
        <div className="absolute inset-0 bg-grid-pattern opacity-40 pointer-events-none" />
        <div className="relative w-full max-w-xl">
          <Card glow className="p-6 sm:p-8">
            <div className="mb-6">
              <Eyebrow>ROZGAARHUB ACCOUNT</Eyebrow>
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-text-primary mt-1">{title}</h1>
              <p className="text-sm text-text-secondary mt-1">{subtitle}</p>
            </div>
            {children}
          </Card>
        </div>
      </main>
    </div>
  );
}

export function LoginPage() {
  const { signIn } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!email.trim() || !password) {
      setError('Please enter your email and password.');
      return;
    }
    setLoading(true);
    const res = await signIn(email.trim(), password);
    setLoading(false);
    if (res.error) {
      setError(res.error);
      return;
    }
    toast('Welcome back to RozgaarHub!', 'success');
    const dest =
      res.role === 'recruiter'
        ? '/recruiter/dashboard'
        : res.role === 'admin'
        ? '/admin/dashboard'
        : '/student/dashboard';
    navigate(dest, { replace: true });
  };

  return (
    <AuthShell title="Welcome back" subtitle="Sign in to access your placement readiness workspace.">
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="flex items-start gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-400">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}
        <div>
          <label className="block text-xs font-medium text-text-secondary mb-1.5">Email Address</label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="w-full rounded-xl border border-border-subtle bg-bg-primary px-3.5 py-2.5 text-sm text-text-primary focus:border-amber-500 focus:outline-none"
          />
        </div>
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="text-xs font-medium text-text-secondary">Password</label>
            <Link to="/forgot-password" className="text-xs text-amber-500 hover:underline">
              Forgot password?
            </Link>
          </div>
          <div className="relative">
            <input
              type={showPw ? 'text' : 'password'}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-xl border border-border-subtle bg-bg-primary px-3.5 py-2.5 pr-10 text-sm text-text-primary focus:border-amber-500 focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setShowPw((v) => !v)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-text-muted hover:text-text-primary"
              aria-label="Toggle password visibility"
            >
              {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>
        <Button type="submit" variant="primary" loading={loading} className="w-full">
          Sign In
        </Button>
      </form>
      <p className="mt-6 text-center text-xs text-text-secondary">
        New to RozgaarHub?{' '}
        <Link to="/signup" className="text-amber-500 font-semibold hover:underline">
          Create an account
        </Link>
      </p>
    </AuthShell>
  );
}

export function SignUpPage() {
  const [searchParams] = useSearchParams();
  const initialRole = searchParams.get('role') === 'recruiter' ? 'recruiter' : 'student';
  const { signUp } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [role, setRole] = useState<'student' | 'recruiter'>(initialRole);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [college, setCollege] = useState('');
  const [department, setDepartment] = useState('');
  const [graduationYear, setGraduationYear] = useState('2026');
  const [leetcodeUsername, setLeetcodeUsername] = useState('');
  const [githubUsername, setGithubUsername] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [designation, setDesignation] = useState('');

  const [lcVerifying, setLcVerifying] = useState(false);
  const [lcPreview, setLcPreview] = useState<{ valid: boolean; realName?: string; avatar?: string | null; totalSolved?: number; error?: string } | null>(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const verifyLeetCode = async () => {
    const uname = leetcodeUsername.trim();
    if (!uname) return;
    setLcVerifying(true);
    setLcPreview(null);
    try {
      const data = await apiGet<{ valid: boolean; realName: string; avatar: string | null; totalSolved: number }>(`/api/leetcode/verify/${encodeURIComponent(uname)}`);
      setLcPreview(data);
    } catch (err: any) {
      setLcPreview({ valid: false, error: err.message || 'Verification unavailable' });
    } finally {
      setLcVerifying(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!fullName.trim() || !email.trim()) {
      setError('Full name and email are required.');
      return;
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }
    if (role === 'student' && (!college.trim() || !department.trim())) {
      setError('Please enter your college and department.');
      return;
    }
    if (role === 'recruiter' && (!companyName.trim() || !designation.trim())) {
      setError('Please enter your company/organization and designation.');
      return;
    }

    setLoading(true);
    const res = await signUp({
      email: email.trim(),
      password,
      role,
      full_name: fullName.trim(),
      college: role === 'student' ? college.trim() : undefined,
      department: role === 'student' ? department.trim() : undefined,
      graduation_year: role === 'student' ? Number(graduationYear) || 2026 : undefined,
      leetcode_username: role === 'student' ? leetcodeUsername.trim() || undefined : undefined,
      github_username: role === 'student' ? githubUsername.trim() || undefined : undefined,
      company_name: role === 'recruiter' ? companyName.trim() : undefined,
      designation: role === 'recruiter' ? designation.trim() : undefined,
    });
    setLoading(false);

    if (res.error) {
      setError(res.error);
      return;
    }

    if (res.needsEmailConfirmation) {
      toast('Account created! Please check your email to confirm your address before signing in.', 'info');
      navigate('/login');
      return;
    }

    toast('Account created! Welcome to RozgaarHub.', 'success');
    navigate(role === 'recruiter' ? '/recruiter/dashboard' : '/student/dashboard', { replace: true });
  };

  return (
    <AuthShell title="Create your RozgaarHub account" subtitle="Select your role to unlock a tailored placement experience.">
      <div className="grid grid-cols-2 gap-3 mb-6">
        <button
          type="button"
          onClick={() => setRole('student')}
          className={`flex items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-semibold transition-all ${
            role === 'student'
              ? 'border-amber-500 bg-amber-500/15 text-amber-500'
              : 'border-border-subtle bg-bg-primary text-text-secondary hover:border-border-strong'
          }`}
        >
          <GraduationCap className="h-4 w-4" /> Student
        </button>
        <button
          type="button"
          onClick={() => setRole('recruiter')}
          className={`flex items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-semibold transition-all ${
            role === 'recruiter'
              ? 'border-amber-500 bg-amber-500/15 text-amber-500'
              : 'border-border-subtle bg-bg-primary text-text-secondary hover:border-border-strong'
          }`}
        >
          <Building2 className="h-4 w-4" /> Recruiter
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="flex items-start gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-400">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-text-secondary mb-1.5">Full Name</label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Swayam Gupta"
              className="w-full rounded-xl border border-border-subtle bg-bg-primary px-3.5 py-2.5 text-sm text-text-primary focus:border-amber-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-text-secondary mb-1.5">
              {role === 'recruiter' ? 'Work Email' : 'Email Address'}
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={role === 'recruiter' ? 'talent@company.com' : 'student@college.edu'}
              className="w-full rounded-xl border border-border-subtle bg-bg-primary px-3.5 py-2.5 text-sm text-text-primary focus:border-amber-500 focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-text-secondary mb-1.5">
            Password <span className="text-text-muted">(minimum 8 characters)</span>
          </label>
          <input
            type="password"
            required
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Create a strong password"
            className="w-full rounded-xl border border-border-subtle bg-bg-primary px-3.5 py-2.5 text-sm text-text-primary focus:border-amber-500 focus:outline-none"
          />
        </div>

        {role === 'student' ? (
          <>
            <div className="grid sm:grid-cols-3 gap-4">
              <div className="sm:col-span-1">
                <label className="block text-xs font-medium text-text-secondary mb-1.5">College</label>
                <input
                  type="text"
                  required
                  value={college}
                  onChange={(e) => setCollege(e.target.value)}
                  placeholder="IIT / NIT / State Univ"
                  className="w-full rounded-xl border border-border-subtle bg-bg-primary px-3.5 py-2.5 text-sm text-text-primary focus:border-amber-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-text-secondary mb-1.5">Department</label>
                <input
                  type="text"
                  required
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  placeholder="CSE / IT / ECE"
                  className="w-full rounded-xl border border-border-subtle bg-bg-primary px-3.5 py-2.5 text-sm text-text-primary focus:border-amber-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-text-secondary mb-1.5">Grad Year</label>
                <input
                  type="number"
                  min={2022}
                  max={2032}
                  value={graduationYear}
                  onChange={(e) => setGraduationYear(e.target.value)}
                  className="w-full rounded-xl border border-border-subtle bg-bg-primary px-3.5 py-2.5 text-sm text-text-primary focus:border-amber-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-text-secondary mb-1.5">LeetCode Username (optional)</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={leetcodeUsername}
                    onChange={(e) => {
                      setLeetcodeUsername(e.target.value);
                      setLcPreview(null);
                    }}
                    placeholder="e.g. tourist"
                    className="flex-1 min-w-0 rounded-xl border border-border-subtle bg-bg-primary px-3 py-2 text-sm text-text-primary focus:border-amber-500 focus:outline-none"
                  />
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={verifyLeetCode}
                    disabled={!leetcodeUsername.trim() || lcVerifying}
                  >
                    {lcVerifying ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : 'Verify'}
                  </Button>
                </div>
                {lcPreview && (
                  <div className="mt-2 flex items-center gap-2 rounded-lg border border-border-subtle bg-bg-subtle px-2.5 py-1.5 text-xs">
                    {lcPreview.valid ? (
                      <>
                        {lcPreview.avatar && <img src={lcPreview.avatar} alt="" className="h-5 w-5 rounded-full" />}
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
                        <span className="text-text-primary font-medium truncate">{lcPreview.realName}</span>
                        <span className="text-text-muted ml-auto">{lcPreview.totalSolved} solved</span>
                      </>
                    ) : (
                      <span className="text-amber-500">{lcPreview.error}</span>
                    )}
                  </div>
                )}
              </div>
              <div>
                <label className="block text-xs font-medium text-text-secondary mb-1.5">GitHub Username (optional)</label>
                <input
                  type="text"
                  value={githubUsername}
                  onChange={(e) => setGithubUsername(e.target.value)}
                  placeholder="octocat"
                  className="w-full rounded-xl border border-border-subtle bg-bg-primary px-3.5 py-2.5 text-sm text-text-primary focus:border-amber-500 focus:outline-none"
                />
              </div>
            </div>
          </>
        ) : (
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-text-secondary mb-1.5">Organization / Company</label>
              <input
                type="text"
                required
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                placeholder="Acme Tech Pvt Ltd"
                className="w-full rounded-xl border border-border-subtle bg-bg-primary px-3.5 py-2.5 text-sm text-text-primary focus:border-amber-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-text-secondary mb-1.5">Designation</label>
              <input
                type="text"
                required
                value={designation}
                onChange={(e) => setDesignation(e.target.value)}
                placeholder="University Recruiter / Eng Manager"
                className="w-full rounded-xl border border-border-subtle bg-bg-primary px-3.5 py-2.5 text-sm text-text-primary focus:border-amber-500 focus:outline-none"
              />
            </div>
          </div>
        )}

        <Button type="submit" variant="primary" loading={loading} className="w-full">
          Create {role === 'recruiter' ? 'Recruiter' : 'Student'} Account
        </Button>
      </form>

      <p className="mt-6 text-center text-xs text-text-secondary">
        Already have an account?{' '}
        <Link to="/login" className="text-amber-500 font-semibold hover:underline">
          Sign in
        </Link>
      </p>
    </AuthShell>
  );
}

export function ForgotPasswordPage() {
  const { toast } = useToast();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    setLoading(false);
    if (error) {
      toast(error.message, 'error');
      return;
    }
    setSent(true);
    toast('Password reset link sent to your email.', 'success');
  };

  return (
    <AuthShell title="Reset your password" subtitle="Enter your account email and we’ll send a recovery link.">
      {sent ? (
        <div className="space-y-4 text-sm text-text-secondary">
          <p className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-emerald-400">
            Check your inbox for a password reset link from RozgaarHub.
          </p>
          <Link to="/login" className="inline-block text-amber-500 font-semibold hover:underline">
            Return to Login
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-text-secondary mb-1.5">Email Address</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full rounded-xl border border-border-subtle bg-bg-primary px-3.5 py-2.5 text-sm text-text-primary focus:border-amber-500 focus:outline-none"
            />
          </div>
          <Button type="submit" variant="primary" loading={loading} className="w-full">
            Send Reset Link
          </Button>
        </form>
      )}
    </AuthShell>
  );
}

export function ResetPasswordPage() {
  const { toast } = useToast();
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 8) {
      toast('Password must be at least 8 characters.', 'warning');
      return;
    }
    setLoading(true);
    const { error } = await supabase.auth.updateUser({ password });
    setLoading(false);
    if (error) {
      toast(error.message, 'error');
      return;
    }
    toast('Password updated! Please sign in.', 'success');
    navigate('/login');
  };

  return (
    <AuthShell title="Set a new password" subtitle="Choose a strong new password for your RozgaarHub account.">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-medium text-text-secondary mb-1.5">New Password (min 8 chars)</label>
          <input
            type="password"
            required
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded-xl border border-border-subtle bg-bg-primary px-3.5 py-2.5 text-sm text-text-primary focus:border-amber-500 focus:outline-none"
          />
        </div>
        <Button type="submit" variant="primary" loading={loading} className="w-full">
          Update Password
        </Button>
      </form>
    </AuthShell>
  );
}
