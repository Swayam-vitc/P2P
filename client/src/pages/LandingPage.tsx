import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  FileSearch,
  Target,
  Map,
  Code2,
  TrendingUp,
  Mic,
  Briefcase,
  Users,
  Sun,
  Moon,
  ChevronDown,
  CheckCircle2,
  Sparkles,
  GraduationCap,
  Building2,
  Send,
} from 'lucide-react';
import { Logo } from '@/components/layout/Logo';
import { FloatingChatbot } from '@/components/layout/FloatingChatbot';
import { useTheme } from '@/contexts/ThemeContext';
import { useToast } from '@/contexts/ToastContext';
import { Button, Card, Eyebrow } from '@/components/ui/Primitives';

const FEATURES = [
  {
    icon: <FileSearch className="h-5 w-5" />,
    title: 'Resume Intelligence',
    desc: 'Instant ATS scoring, section-level feedback, missing keyword detection, and one-click skill extraction.',
  },
  {
    icon: <Target className="h-5 w-5" />,
    title: 'Skill Gap Analysis',
    desc: 'Compare your current profile against target industry roles with radar charts and prioritized gap remediation.',
  },
  {
    icon: <Map className="h-5 w-5" />,
    title: 'Career Roadmap',
    desc: 'Week-by-week learning milestones, curated resources, and capstone projects persisted as you progress.',
  },
  {
    icon: <Code2 className="h-5 w-5" />,
    title: 'Coding Insights',
    desc: 'Live LeetCode GraphQL sync for solved counts, streaks, contest ratings, topic mastery, and weak-area tips.',
  },
  {
    icon: <TrendingUp className="h-5 w-5" />,
    title: 'Placement Prediction',
    desc: 'Transparent readiness probability factoring DSA, ATS score, mock interviews, and project proof.',
  },
  {
    icon: <Mic className="h-5 w-5" />,
    title: 'Mock Interviews',
    desc: '14 specialized AI interview modes including Technical, HR, System Design, and live DSA code execution.',
  },
  {
    icon: <Briefcase className="h-5 w-5" />,
    title: 'Job Discovery',
    desc: 'Curated opportunities posted directly by verified recruiters with role match scoring and tracking.',
  },
  {
    icon: <Users className="h-5 w-5" />,
    title: 'Recruiter Intelligence',
    desc: 'Explainable JD-to-candidate matching, skill-filtered talent search, and shortlist pipeline management.',
  },
];

const STEPS = [
  { num: '01', title: 'Create Profile', desc: 'Sign up as a Student or Recruiter, link your LeetCode & GitHub, and set target roles.' },
  { num: '02', title: 'Analyse Readiness', desc: 'Scan your resume, benchmark DSA stats, and uncover exact skill gaps in seconds.' },
  { num: '03', title: 'Follow Roadmap', desc: 'Execute structured weekly tasks, build portfolio projects, and track completion.' },
  { num: '04', title: 'Get Placement-Ready', desc: 'Sharpen answers in AI mock interviews and apply directly to matched roles.' },
];

const FAQS = [
  {
    q: 'How does RozgaarHub calculate my Placement Readiness Score?',
    a: 'We combine your verified skill overlap for a target role, resume ATS structure, live LeetCode problem-solving signals, and mock interview performance into an explainable 0–100 score.',
  },
  {
    q: 'Do I need external AI API keys to use RozgaarHub?',
    a: 'No! Optional AI providers (Gemini, OpenAI, Ollama, Deepgram, ElevenLabs) enhance responses when configured, and every module works reliably with built-in analytical engines when keys are absent.',
  },
  {
    q: 'How do recruiters discover candidates on RozgaarHub?',
    a: 'Recruiters can post jobs, search student profiles by skills, college, and readiness signals, and run explainable Job Description matching to shortlist candidates transparently.',
  },
  {
    q: 'Can I export my built resume for campus placements?',
    a: 'Yes! Our Resume Builder offers three clean, ATS-friendly templates with live A4 preview and instant PDF export.',
  },
];

export function LandingPage() {
  const { theme, toggleTheme } = useTheme();
  const { toast } = useToast();
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [contactForm, setContactForm] = useState({ name: '', email: '', message: '' });

  const handleContact = (e: React.FormEvent) => {
    e.preventDefault();
    if (!contactForm.name.trim() || !contactForm.email.trim() || !contactForm.message.trim()) {
      toast('Please fill in all contact fields.', 'warning');
      return;
    }
    toast('Message received! Our placement team will reach out shortly.', 'success');
    setContactForm({ name: '', email: '', message: '' });
  };

  return (
    <div className="min-h-screen bg-bg-primary text-text-primary">
      {/* Sticky Navigation */}
      <header className="sticky top-0 z-40 border-b border-border-subtle bg-bg-primary/80 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Logo to="/" />
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-text-secondary">
            <a href="#home" className="hover:text-amber-500 transition-colors">Home</a>
            <a href="#features" className="hover:text-amber-500 transition-colors">Features</a>
            <a href="#about" className="hover:text-amber-500 transition-colors">About</a>
            <a href="#contact" className="hover:text-amber-500 transition-colors">Contact</a>
          </nav>
          <div className="flex items-center gap-2.5">
            <button
              onClick={toggleTheme}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-border-subtle bg-bg-elevated text-text-secondary hover:text-amber-500 transition-colors"
              aria-label="Toggle theme"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <Link to="/login">
              <Button variant="ghost" size="sm">Login</Button>
            </Link>
            <Link to="/signup">
              <Button variant="primary" size="sm">Get Started</Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section id="home" className="relative overflow-hidden border-b border-border-subtle">
        <div className="absolute inset-0 bg-grid-pattern opacity-60 pointer-events-none" />
        <div className="absolute top-12 left-1/2 -translate-x-1/2 w-[680px] h-[360px] amber-radial-glow pointer-events-none" />

        <div className="relative max-w-5xl mx-auto px-4 sm:px-6 pt-20 pb-24 sm:pt-28 sm:pb-32 text-center">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="inline-flex items-center gap-2 rounded-full border border-amber-500/30 bg-amber-500/10 px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.2em] text-amber-500 mb-8"
          >
            <Sparkles className="h-3.5 w-3.5" />
            AI PLACEMENT ENGINE
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.05 }}
            className="font-display text-5xl sm:text-7xl lg:text-[78px] font-extrabold tracking-tight leading-[1.03] text-text-primary dark:drop-shadow-[0_0_28px_rgba(245,158,11,0.38)]"
          >
            <span className="block">RozgaarHub</span>
            <span className="block">connects</span>
            <span className="block">academics and</span>
            <span className="block">industry</span>
          </motion.h1>

          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.1 }}
            className="mt-3"
          >
            <span className="font-script text-amber-400 text-4xl sm:text-6xl font-bold inline-block dark:drop-shadow-[0_0_18px_rgba(245,158,11,0.4)]">
              bridging the gap
            </span>
          </motion.div>

          <motion.p
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.12 }}
            className="mt-6 text-base sm:text-lg text-text-secondary max-w-2xl mx-auto leading-relaxed"
          >
            AI-powered placement readiness analysis that identifies skill gaps, creates personalized roadmaps, and predicts your placement success.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.2 }}
            className="mt-10 flex flex-wrap items-center justify-center gap-4"
          >
            <Link to="/signup">
              <Button variant="primary" size="lg" className="shadow-amber-glow">
                Get Started
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
            <Link to="/login">
              <Button variant="secondary" size="lg">
                Explore Dashboard
              </Button>
            </Link>
          </motion.div>

          {/* Outcome Metrics */}
          <div className="mt-16 grid grid-cols-2 sm:grid-cols-4 gap-4 max-w-3xl mx-auto">
            {[
              { value: '14+', label: 'AI Interview Modes' },
              { value: '8+', label: 'Career Role Taxonomies' },
              { value: 'Live', label: 'LeetCode GraphQL Sync' },
              { value: '100%', label: 'RLS-Secured Workspace' },
            ].map((m) => (
              <div key={m.label} className="rounded-2xl border border-border-subtle bg-bg-card/80 backdrop-blur-sm p-4">
                <p className="font-display text-2xl font-extrabold text-amber-500">{m.value}</p>
                <p className="text-xs text-text-muted mt-1">{m.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="max-w-7xl mx-auto px-4 sm:px-6 py-20">
        <div className="text-center max-w-2xl mx-auto mb-14 space-y-2">
          <Eyebrow>COMPLETE PLACEMENT SUITE</Eyebrow>
          <h2 className="font-display text-3xl sm:text-4xl font-bold text-text-primary">
            Everything needed to go from campus to offer letter
          </h2>
          <p className="text-sm text-text-secondary">
            Built for students preparing for technical &amp; product roles, and recruiters discovering verified talent.
          </p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {FEATURES.map((f) => (
            <Card key={f.title} className="hover:border-amber-500/40 transition-all group">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/12 text-amber-500 border border-amber-500/20 mb-4 group-hover:scale-105 transition-transform">
                {f.icon}
              </div>
              <h3 className="font-display text-base font-bold text-text-primary mb-1.5">{f.title}</h3>
              <p className="text-xs sm:text-sm text-text-secondary leading-relaxed">{f.desc}</p>
            </Card>
          ))}
        </div>
      </section>

      {/* How It Works */}
      <section id="about" className="border-y border-border-subtle bg-bg-elevated/60 py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="text-center max-w-xl mx-auto mb-12 space-y-2">
            <Eyebrow>HOW IT WORKS</Eyebrow>
            <h2 className="font-display text-3xl font-bold text-text-primary">Four steps to placement readiness</h2>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {STEPS.map((s) => (
              <Card key={s.num}>
                <span className="font-display text-2xl font-extrabold text-amber-500">{s.num}</span>
                <h3 className="font-display text-lg font-bold text-text-primary mt-3 mb-1.5">{s.title}</h3>
                <p className="text-sm text-text-secondary leading-relaxed">{s.desc}</p>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Role Cards */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-20">
        <div className="grid md:grid-cols-2 gap-6">
          <Card glow className="flex flex-col justify-between p-7">
            <div>
              <div className="inline-flex items-center gap-2 rounded-xl bg-amber-500/15 text-amber-500 px-3 py-1.5 text-xs font-semibold mb-4">
                <GraduationCap className="h-4 w-4" /> FOR STUDENTS
              </div>
              <h3 className="font-display text-2xl font-bold text-text-primary mb-2">
                Turn preparation into measurable readiness
              </h3>
              <p className="text-sm text-text-secondary mb-5">
                Audit your resume, track live LeetCode progress, close skill gaps, practice 14 mock interview modes, and apply to curated jobs.
              </p>
              <ul className="space-y-2 text-sm text-text-secondary mb-6">
                {['ATS Resume Analyzer & 3-Template Builder', 'Skill Gap Radar & Persisted Learning Roadmap', 'Live Monaco DSA Sandbox & AI Interviewer'].map((item) => (
                  <li key={item} className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
            <Link to="/signup?role=student">
              <Button variant="primary">Join as Student <ArrowRight className="h-4 w-4" /></Button>
            </Link>
          </Card>

          <Card className="flex flex-col justify-between p-7">
            <div>
              <div className="inline-flex items-center gap-2 rounded-xl bg-sky-500/15 text-sky-400 px-3 py-1.5 text-xs font-semibold mb-4">
                <Building2 className="h-4 w-4" /> FOR RECRUITERS
              </div>
              <h3 className="font-display text-2xl font-bold text-text-primary mb-2">
                Discover verified, placement-ready talent
              </h3>
              <p className="text-sm text-text-secondary mb-5">
                Publish roles straight to student job boards, match job descriptions with explainable skill scoring, and manage your hiring pipeline.
              </p>
              <ul className="space-y-2 text-sm text-text-secondary mb-6">
                {['Explainable JD-to-Candidate Matcher', 'Skill, College & Readiness Filters', 'Shortlist Pipeline & Stage Notes'].map((item) => (
                  <li key={item} className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-sky-400 shrink-0" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
            <Link to="/signup?role=recruiter">
              <Button variant="secondary">Join as Recruiter <ArrowRight className="h-4 w-4" /></Button>
            </Link>
          </Card>
        </div>
      </section>

      {/* Testimonials */}
      <section className="border-y border-border-subtle bg-bg-elevated/50 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="text-center mb-10 space-y-2">
            <Eyebrow>STUDENT &amp; CAMPUS STORIES</Eyebrow>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-text-primary">Built for real placement outcomes</h2>
          </div>
          <div className="grid md:grid-cols-3 gap-5">
            {[
              {
                quote: 'The Skill Gap Radar showed me I was missing Docker and SQL indexing for Backend roles. Two weeks on the roadmap and my mock scores jumped from 61 to 84.',
                name: 'Ananya Sharma',
                role: 'B.Tech CSE, Placed as Backend Engineer',
              },
              {
                quote: 'Practicing DSA with the Monaco code editor and instant complexity feedback made technical rounds feel familiar instead of intimidating.',
                name: 'Rohan Verma',
                role: 'Final Year IT, Software Engineer Intern',
              },
              {
                quote: 'As a campus recruiter, the explainable JD Matcher saved hours of manual screening while keeping our shortlist criteria transparent.',
                name: 'Meera Nair',
                role: 'Talent Partner, CloudScale Systems',
              },
            ].map((t) => (
              <Card key={t.name}>
                <p className="text-sm text-text-secondary leading-relaxed mb-4">“{t.quote}”</p>
                <p className="text-sm font-bold text-text-primary">{t.name}</p>
                <p className="text-xs text-amber-500">{t.role}</p>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ + Contact */}
      <section id="contact" className="max-w-7xl mx-auto px-4 sm:px-6 py-20 grid lg:grid-cols-2 gap-10">
        <div>
          <Eyebrow>FAQ</Eyebrow>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-text-primary mt-1.5 mb-6">
            Frequently asked questions
          </h2>
          <div className="space-y-3">
            {FAQS.map((item, idx) => (
              <div key={item.q} className="rounded-2xl border border-border-subtle bg-bg-card overflow-hidden">
                <button
                  onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                  className="w-full flex items-center justify-between gap-4 px-5 py-4 text-left font-medium text-sm text-text-primary"
                >
                  <span>{item.q}</span>
                  <ChevronDown className={`h-4 w-4 text-amber-500 transition-transform ${openFaq === idx ? 'rotate-180' : ''}`} />
                </button>
                {openFaq === idx && (
                  <div className="px-5 pb-4 text-sm text-text-secondary border-t border-border-subtle pt-3">
                    {item.a}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        <Card className="p-6 sm:p-7">
          <Eyebrow>CONTACT US</Eyebrow>
          <h2 className="font-display text-2xl font-bold text-text-primary mt-1.5 mb-2">Partner or reach out</h2>
          <p className="text-sm text-text-secondary mb-6">
            Questions about campus onboarding, recruiter access, or competition demos? Send us a note.
          </p>
          <form onSubmit={handleContact} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-text-secondary mb-1.5">Full Name</label>
              <input
                type="text"
                value={contactForm.name}
                onChange={(e) => setContactForm((p) => ({ ...p, name: e.target.value }))}
                placeholder="Swayam Gupta"
                className="w-full rounded-xl border border-border-subtle bg-bg-primary px-3.5 py-2.5 text-sm text-text-primary focus:border-amber-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-text-secondary mb-1.5">Email Address</label>
              <input
                type="email"
                value={contactForm.email}
                onChange={(e) => setContactForm((p) => ({ ...p, email: e.target.value }))}
                placeholder="you@college.edu"
                className="w-full rounded-xl border border-border-subtle bg-bg-primary px-3.5 py-2.5 text-sm text-text-primary focus:border-amber-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-text-secondary mb-1.5">Message</label>
              <textarea
                rows={4}
                value={contactForm.message}
                onChange={(e) => setContactForm((p) => ({ ...p, message: e.target.value }))}
                placeholder="Tell us how we can help..."
                className="w-full rounded-xl border border-border-subtle bg-bg-primary px-3.5 py-2.5 text-sm text-text-primary focus:border-amber-500 focus:outline-none"
              />
            </div>
            <Button type="submit" variant="primary" className="w-full">
              Send Message <Send className="h-4 w-4" />
            </Button>
          </form>
        </Card>
      </section>

      {/* Footer */}
      <footer className="border-t border-border-subtle bg-bg-elevated py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <Logo to="/" />
          <p className="text-xs text-text-muted">
            © {new Date().getFullYear()} RozgaarHub. Bridging academics and industry.
          </p>
          <div className="flex items-center gap-5 text-xs text-text-secondary">
            <a href="#features" className="hover:text-amber-500">Features</a>
            <Link to="/login" className="hover:text-amber-500">Login</Link>
            <Link to="/signup" className="hover:text-amber-500">Sign Up</Link>
          </div>
        </div>
      </footer>

      <FloatingChatbot />
    </div>
  );
}
