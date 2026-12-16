import React, { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  User,
  FileSearch,
  FileEdit,
  Target,
  Map,
  Code2,
  TrendingUp,
  Mic,
  Building2,
  Briefcase,
  Bell,
  Settings,
  Users,
  FileCheck2,
  Star,
  PlusCircle,
  ShieldCheck,
  PanelLeftClose,
  PanelLeftOpen,
  Sun,
  Moon,
  LogOut,
  Menu,
  X,
} from 'lucide-react';
import { clsx } from 'clsx';
import { useAuth } from '@/contexts/AuthContext';
import { useTheme } from '@/contexts/ThemeContext';
import { Logo } from './Logo';
import { FloatingChatbot } from './FloatingChatbot';

interface NavItem {
  label: string;
  to: string;
  icon: React.ReactNode;
}

const STUDENT_NAV: NavItem[] = [
  { label: 'Dashboard', to: '/student/dashboard', icon: <LayoutDashboard className="h-4 w-4" /> },
  { label: 'Profile', to: '/student/profile', icon: <User className="h-4 w-4" /> },
  { label: 'Resume Analyzer', to: '/student/resume-analyzer', icon: <FileSearch className="h-4 w-4" /> },
  { label: 'Resume Builder', to: '/student/resume-builder', icon: <FileEdit className="h-4 w-4" /> },
  { label: 'Skill Gap Analysis', to: '/student/skill-gap', icon: <Target className="h-4 w-4" /> },
  { label: 'Learning Roadmap', to: '/student/roadmap', icon: <Map className="h-4 w-4" /> },
  { label: 'Coding Profiles', to: '/student/coding-profiles', icon: <Code2 className="h-4 w-4" /> },
  { label: 'Placement Prediction', to: '/student/placement-prediction', icon: <TrendingUp className="h-4 w-4" /> },
  { label: 'Mock Interviews', to: '/student/mock-interviews', icon: <Mic className="h-4 w-4" /> },
  { label: 'Company Tracker', to: '/student/company-tracker', icon: <Building2 className="h-4 w-4" /> },
  { label: 'Job Board', to: '/student/jobs', icon: <Briefcase className="h-4 w-4" /> },
];

const RECRUITER_NAV: NavItem[] = [
  { label: 'Dashboard', to: '/recruiter/dashboard', icon: <LayoutDashboard className="h-4 w-4" /> },
  { label: 'Candidate Search', to: '/recruiter/candidates', icon: <Users className="h-4 w-4" /> },
  { label: 'JD Matcher', to: '/recruiter/jd-matcher', icon: <FileCheck2 className="h-4 w-4" /> },
  { label: 'Shortlisted', to: '/recruiter/shortlisted', icon: <Star className="h-4 w-4" /> },
  { label: 'Post Job', to: '/recruiter/post-job', icon: <PlusCircle className="h-4 w-4" /> },
];

const ADMIN_NAV: NavItem[] = [
  { label: 'Admin Overview', to: '/admin/dashboard', icon: <ShieldCheck className="h-4 w-4" /> },
];

export function DashboardShell() {
  const { profile, signOut } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const role = profile?.role || 'student';
  const navItems = role === 'recruiter' ? RECRUITER_NAV : role === 'admin' ? ADMIN_NAV : STUDENT_NAV;
  const homePath = role === 'recruiter' ? '/recruiter/dashboard' : role === 'admin' ? '/admin/dashboard' : '/student/dashboard';

  const handleSignOut = async () => {
    await signOut();
    navigate('/login');
  };

  const renderLinks = (onItemClick?: () => void, isCollapsed = false) => (
    <nav className="flex-1 space-y-1 px-2.5 py-3 overflow-y-auto">
      {navItems.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          onClick={onItemClick}
          className={({ isActive }) =>
            clsx(
              'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all',
              isActive
                ? 'bg-amber-500/15 text-amber-400 border border-amber-500/25 font-semibold'
                : 'text-text-secondary hover:bg-bg-subtle hover:text-text-primary border border-transparent',
              isCollapsed && 'justify-center px-2'
            )
          }
          title={isCollapsed ? item.label : undefined}
        >
          <span className="shrink-0">{item.icon}</span>
          {!isCollapsed && <span className="truncate">{item.label}</span>}
        </NavLink>
      ))}
    </nav>
  );

  const renderFooterActions = (onItemClick?: () => void, isCollapsed = false) => (
    <div className="p-2.5 border-t border-border-subtle space-y-1">
      <NavLink
        to={`/${role}/notifications`}
        onClick={onItemClick}
        className={({ isActive }) =>
          clsx(
            'flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-all',
            isActive
              ? 'bg-amber-500/15 text-amber-400 border border-amber-500/25 font-semibold'
              : 'text-text-secondary hover:bg-bg-subtle hover:text-text-primary border border-transparent',
            isCollapsed && 'justify-center px-2'
          )
        }
        title={isCollapsed ? 'Notifications' : undefined}
      >
        <Bell className="h-4 w-4 shrink-0" />
        {!isCollapsed && <span>Notifications</span>}
      </NavLink>

      <NavLink
        to={`/${role}/settings`}
        onClick={onItemClick}
        className={({ isActive }) =>
          clsx(
            'flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-all',
            isActive
              ? 'bg-amber-500/15 text-amber-400 border border-amber-500/25 font-semibold'
              : 'text-text-secondary hover:bg-bg-subtle hover:text-text-primary border border-transparent',
            isCollapsed && 'justify-center px-2'
          )
        }
        title={isCollapsed ? 'Settings' : undefined}
      >
        <Settings className="h-4 w-4 shrink-0" />
        {!isCollapsed && <span>Settings</span>}
      </NavLink>

      <button
        type="button"
        onClick={toggleTheme}
        className={clsx(
          'flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-text-secondary hover:bg-bg-subtle hover:text-text-primary transition-colors',
          isCollapsed && 'justify-center px-2'
        )}
        title={isCollapsed ? 'Toggle Theme' : undefined}
      >
        {theme === 'dark' ? <Sun className="h-4 w-4 shrink-0 text-amber-400" /> : <Moon className="h-4 w-4 shrink-0" />}
        {!isCollapsed && <span>Toggle Theme</span>}
      </button>

      <button
        type="button"
        onClick={handleSignOut}
        className={clsx(
          'flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-text-secondary hover:bg-rose-500/10 hover:text-rose-400 transition-colors',
          isCollapsed && 'justify-center px-2'
        )}
        title={isCollapsed ? 'Logout' : undefined}
      >
        <LogOut className="h-4 w-4 shrink-0" />
        {!isCollapsed && <span>Logout</span>}
      </button>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-bg-primary text-text-primary">
      {/* Desktop Sidebar */}
      <aside
        className={clsx(
          'hidden lg:flex flex-col border-r border-border-subtle bg-bg-elevated sticky top-0 h-screen transition-all duration-200 no-print',
          collapsed ? 'w-[74px]' : 'w-64'
        )}
      >
        <div className={clsx('flex items-center h-16 px-4 border-b border-border-subtle', collapsed ? 'justify-center' : 'justify-between')}>
          <Logo to={homePath} compact={collapsed} showTagline />
          {!collapsed && (
            <button
              onClick={() => setCollapsed(true)}
              className="rounded-lg p-1.5 text-text-muted hover:text-text-primary hover:bg-bg-subtle"
              aria-label="Collapse sidebar"
            >
              <PanelLeftClose className="h-4 w-4" />
            </button>
          )}
        </div>

        {collapsed && (
          <div className="flex justify-center pt-2">
            <button
              onClick={() => setCollapsed(false)}
              className="rounded-lg p-1.5 text-text-muted hover:text-text-primary hover:bg-bg-subtle"
              aria-label="Expand sidebar"
            >
              <PanelLeftOpen className="h-4 w-4" />
            </button>
          </div>
        )}

        {renderLinks(undefined, collapsed)}
        {renderFooterActions(undefined, collapsed)}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex no-print">
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setMobileOpen(false)} />
          <aside className="relative z-10 w-72 max-w-[85vw] bg-bg-elevated border-r border-border-subtle flex flex-col h-full">
            <div className="flex items-center justify-between h-16 px-4 border-b border-border-subtle">
              <Logo to={homePath} showTagline />
              <button
                onClick={() => setMobileOpen(false)}
                className="rounded-lg p-1.5 text-text-muted hover:text-text-primary"
                aria-label="Close navigation menu"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {renderLinks(() => setMobileOpen(false), false)}
            {renderFooterActions(() => setMobileOpen(false), false)}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 h-16 border-b border-border-subtle bg-bg-elevated/85 backdrop-blur-md px-4 sm:px-6 flex items-center justify-between gap-4 no-print">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden rounded-xl p-2 border border-border-subtle text-text-secondary hover:text-text-primary"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="hidden sm:flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-text-muted">
              <span className="h-2 w-2 rounded-full bg-amber-500" />
              <span>{role} workspace</span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              onClick={toggleTheme}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-border-subtle bg-bg-card text-text-secondary hover:text-amber-500 transition-colors"
              aria-label="Toggle color theme"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            <button
              onClick={() => navigate(`/${role}/notifications`)}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-border-subtle bg-bg-card text-text-secondary hover:text-amber-500 transition-colors"
              aria-label="Notifications"
            >
              <Bell className="h-4 w-4" />
            </button>

            <button
              onClick={() => navigate(role === 'student' ? '/student/profile' : `/${role}/settings`)}
              className="flex items-center gap-2.5 rounded-xl border border-border-subtle bg-bg-card px-2.5 py-1.5 hover:border-amber-500/40 transition-colors"
            >
              {profile?.avatar_url ? (
                <img src={profile.avatar_url} alt="" className="h-7 w-7 rounded-lg object-cover" />
              ) : (
                <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-amber-500/15 text-amber-500 font-bold text-xs">
                  {(profile?.full_name || 'U').charAt(0).toUpperCase()}
                </div>
              )}
              <div className="hidden md:block text-left">
                <p className="text-xs font-semibold text-text-primary leading-tight max-w-[120px] truncate">
                  {profile?.full_name || 'RozgaarHub User'}
                </p>
                <p className="text-[10px] text-text-muted capitalize">{role}</p>
              </div>
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>

      <FloatingChatbot />
    </div>
  );
}
