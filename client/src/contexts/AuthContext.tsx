import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';
import type { UserProfile, UserRole } from '@/types';

interface AuthContextValue {
  session: Session | null;
  user: User | null;
  profile: UserProfile | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<{ error: string | null; role?: UserRole }>;
  signUp: (payload: {
    email: string;
    password: string;
    role: 'student' | 'recruiter';
    full_name: string;
    college?: string;
    department?: string;
    graduation_year?: number;
    leetcode_username?: string;
    github_username?: string;
    company_name?: string;
    designation?: string;
  }) => Promise<{ error: string | null; needsEmailConfirmation?: boolean }>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  updateProfile: (patch: Partial<UserProfile>) => Promise<{ error: string | null }>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function computeCompleteness(p: Partial<UserProfile>): number {
  let score = 20;
  if (p.full_name) score += 10;
  if (p.role === 'recruiter') {
    if (p.company_name) score += 35;
    if (p.designation) score += 35;
    return Math.min(100, score);
  }
  if (p.college && p.department) score += 15;
  if (p.target_roles && p.target_roles.length > 0) score += 15;
  if (p.skills && p.skills.length >= 3) score += 20;
  if (p.leetcode_username) score += 10;
  if (p.career_goals) score += 10;
  return Math.min(100, score);
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchProfile = useCallback(async (u: User | null) => {
    if (!u) {
      setProfile(null);
      return null;
    }
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', u.id)
      .maybeSingle();

    if (error) {
      console.warn('Profile fetch warning:', error.message);
    }

    if (data) {
      setProfile(data as UserProfile);
      return data as UserProfile;
    }

    // Fallback construct from auth metadata if trigger hasn't settled yet
    const meta = u.user_metadata || {};
    const fallbackRole: UserRole = meta.role === 'recruiter' ? 'recruiter' : 'student';
    const fallback: UserProfile = {
      id: u.id,
      role: fallbackRole,
      full_name: meta.full_name || u.email?.split('@')[0] || 'User',
      email: u.email || '',
      college: meta.college || null,
      department: meta.department || null,
      graduation_year: meta.graduation_year ? Number(meta.graduation_year) : null,
      leetcode_username: meta.leetcode_username || null,
      github_username: meta.github_username || null,
      company_name: meta.company_name || null,
      designation: meta.designation || null,
      target_roles: ['Full Stack Developer'],
      skills: [],
      skill_proficiencies: {},
      profile_completeness: 35,
    };
    setProfile(fallback);
    return fallback;
  }, []);

  useEffect(() => {
    let mounted = true;
    supabase.auth.getSession().then(async ({ data }) => {
      if (!mounted) return;
      setSession(data.session);
      setUser(data.session?.user ?? null);
      await fetchProfile(data.session?.user ?? null);
      if (mounted) setLoading(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange(async (_event, nextSession) => {
      setSession(nextSession);
      setUser(nextSession?.user ?? null);
      await fetchProfile(nextSession?.user ?? null);
      setLoading(false);
    });

    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, [fetchProfile]);

  const formatAuthError = (msg: string) => {
    if (/load failed|failed to fetch|networkerror/i.test(msg)) {
      return `Cannot reach Supabase (${import.meta.env.VITE_SUPABASE_URL}). Check your internet connection or verify the Supabase project is active (not paused/deleted) in Supabase Dashboard.`;
    }
    return msg;
  };

  const signIn = async (email: string, password: string) => {
    try {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) return { error: formatAuthError(error.message) };
      const loaded = await fetchProfile(data.user);
      return { error: null, role: loaded?.role || 'student' };
    } catch (err: any) {
      return { error: formatAuthError(err?.message || 'Sign in failed') };
    }
  };

  const signUp = async (payload: {
    email: string;
    password: string;
    role: 'student' | 'recruiter';
    full_name: string;
    college?: string;
    department?: string;
    graduation_year?: number;
    leetcode_username?: string;
    github_username?: string;
    company_name?: string;
    designation?: string;
  }) => {
    try {
      const { data, error } = await supabase.auth.signUp({
        email: payload.email,
        password: payload.password,
        options: {
          data: {
            role: payload.role,
            full_name: payload.full_name,
            college: payload.college || null,
            department: payload.department || null,
            graduation_year: payload.graduation_year || null,
            leetcode_username: payload.leetcode_username || null,
            github_username: payload.github_username || null,
            company_name: payload.company_name || null,
            designation: payload.designation || null,
          },
        },
      });
      if (error) return { error: formatAuthError(error.message) };
      const needsEmailConfirmation = Boolean(data.user && !data.session);
      if (data.session?.user) {
        await fetchProfile(data.session.user);
      }
      return { error: null, needsEmailConfirmation };
    } catch (err: any) {
      return { error: formatAuthError(err?.message || 'Sign up failed') };
    }
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    setProfile(null);
    setUser(null);
    setSession(null);
  };

  const refreshProfile = async () => {
    await fetchProfile(user);
  };

  const updateProfile = async (patch: Partial<UserProfile>) => {
    if (!user) return { error: 'Not authenticated' };
    const merged = { ...(profile || {}), ...patch };
    const completeness = computeCompleteness(merged);
    const { data, error } = await supabase
      .from('profiles')
      .update({ ...patch, profile_completeness: completeness, updated_at: new Date().toISOString() })
      .eq('id', user.id)
      .select()
      .single();

    if (error) return { error: error.message };
    setProfile(data as UserProfile);
    return { error: null };
  };

  return (
    <AuthContext.Provider
      value={{ session, user, profile, loading, signIn, signUp, signOut, refreshProfile, updateProfile }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
