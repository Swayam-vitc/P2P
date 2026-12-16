import { useEffect, useState } from 'react';
import {
  Brain,
  Code2,
  Calculator,
  Clock,
  History,
  Play,
  ArrowLeft,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import type { MockInterviewSession } from '@/types';
import { Badge, Button, Card, EmptyState, SectionHeader } from '@/components/ui/Primitives';
import { TechnicalAssessment } from '@/components/assessments/TechnicalAssessment';
import { AptitudeAssessment } from '@/components/assessments/AptitudeAssessment';
import { DsaAssessment } from '@/components/assessments/DsaAssessment';

export function MockInterviewPage() {
  const { user } = useAuth();
  const [mode, setMode] = useState<'hub' | 'technical' | 'aptitude' | 'dsa' | 'history'>('hub');
  const [history, setHistory] = useState<MockInterviewSession[]>([]);

  const loadHistory = async () => {
    if (!user) return;
    const { data } = await supabase
      .from('mock_interviews')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });
    if (data) setHistory(data as MockInterviewSession[]);
  };

  useEffect(() => {
    loadHistory();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, mode]);

  if (mode === 'technical') return <TechnicalAssessment onExit={() => setMode('hub')} />;
  if (mode === 'aptitude') return <AptitudeAssessment onExit={() => setMode('hub')} />;
  if (mode === 'dsa') return <DsaAssessment onExit={() => setMode('hub')} />;

  if (mode === 'history') {
    return (
      <div className="space-y-6">
        <SectionHeader
          eyebrow="ASSESSMENT ARCHIVE"
          title="Assessment &amp; Interview History"
          description="Track your scores across Technical, Aptitude, and DSA Coding assessments."
          actions={
            <Button variant="secondary" size="sm" onClick={() => setMode('hub')}>
              <ArrowLeft className="h-4 w-4" /> Back to Assessments
            </Button>
          }
        />

        {history.length === 0 ? (
          <EmptyState
            icon={<History className="h-6 w-6" />}
            title="No Assessments Completed Yet"
            description="Complete a Technical, Aptitude, or DSA Coding assessment to track your readiness trend."
            action={<Button variant="primary" size="sm" onClick={() => setMode('hub')}>Start Assessment</Button>}
          />
        ) : (
          <div className="grid md:grid-cols-2 gap-4">
            {history.map((item) => (
              <Card key={item.id} className="flex items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <Badge variant="amber">{item.interview_type}</Badge>
                    <Badge variant="blue">{item.company_mode}</Badge>
                  </div>
                  <p className="font-bold text-sm text-text-primary">{item.target_role}</p>
                  <p className="text-xs text-text-muted">{new Date(item.created_at).toLocaleDateString()}</p>
                </div>
                <p className="font-display text-2xl font-extrabold text-amber-500">
                  {item.overall_score ?? '—'}{item.overall_score !== null && item.overall_score !== undefined ? '%' : ''}
                </p>
              </Card>
            ))}
          </div>
        )}
      </div>
    );
  }

  const primaryCards = [
    {
      id: 'technical' as const,
      title: 'Technical Assessment',
      icon: <Brain className="h-6 w-6" />,
      desc: 'Timed objective MCQs + subjective prompts covering OOP, DBMS, OS, Networks, SQL, APIs, React, Node.js, and System Design.',
      tags: ['Objective MCQs', 'Subjective Rubric', 'Topic Scorecard'],
      duration: '12–30 min',
      difficulty: 'Medium / Hard',
    },
    {
      id: 'aptitude' as const,
      title: 'Aptitude Assessment',
      icon: <Calculator className="h-6 w-6" />,
      desc: 'Placement OA-style timed quiz (1 min/question) across 19 Quantitative, 14 Logical Reasoning, and 9 Verbal Ability modules.',
      tags: ['1-Min Timer', 'Answer Palette', '42 Syllabus Modules'],
      duration: '10–20 min',
      difficulty: 'Adaptive',
    },
    {
      id: 'dsa' as const,
      title: 'DSA Coding Assessment',
      icon: <Code2 className="h-6 w-6" />,
      desc: 'LeetCode-style coding arena with Monaco Editor, visible & hidden test cases, Piston sandbox execution, and complexity analysis.',
      tags: ['Code Editor', 'Live Execution', 'Time/Space Review'],
      duration: '30–60 min',
      difficulty: 'Easy – Hard',
    },
  ];

  return (
    <div className="space-y-6">
      <SectionHeader
        eyebrow="AI INTERVIEW ENGINE"
        title="Mock Interviews"
        description="Structured Technical, Aptitude, and DSA Coding assessments designed to benchmark your real placement readiness."
      />

      {/* Ready for your next interview panel */}
      <Card glow className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-amber-500/30 p-6">
        <div className="space-y-1.5">
          <h2 className="font-display text-xl font-bold text-text-primary">
            Ready for your next interview?
          </h2>
          <p className="text-xs sm:text-sm text-text-secondary max-w-xl">
            Select an assessment mode below. Objective quizzes and DSA test cases are graded deterministically, with compact AI review for subjective and complexity insights.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5 shrink-0">
          <Button variant="primary" size="sm" onClick={() => setMode('technical')}>
            <Sparkles className="h-4 w-4" /> Start Assessment
          </Button>
          <Button variant="secondary" size="sm" onClick={() => setMode('history')}>
            <History className="h-4 w-4" /> View History ({history.length})
          </Button>
        </div>
      </Card>

      {/* Three Primary Assessment Cards */}
      <div className="space-y-3">
        <h2 className="font-display text-lg font-bold text-text-primary">Interview &amp; Assessment Types</h2>
        <div className="grid md:grid-cols-3 gap-5">
          {primaryCards.map((card) => (
            <Card key={card.id} className="flex flex-col justify-between p-6 hover:border-amber-500/45 transition-colors">
              <div>
                <div className="flex items-center justify-between gap-2 mb-4">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-500 border border-amber-500/25">
                    {card.icon}
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="amber">{card.difficulty}</Badge>
                    <span className="inline-flex items-center gap-1 text-xs text-text-muted">
                      <Clock className="h-3.5 w-3.5" /> {card.duration}
                    </span>
                  </div>
                </div>
                <h3 className="font-display text-lg font-bold text-text-primary mb-1.5">{card.title}</h3>
                <p className="text-xs text-text-secondary mb-4 leading-relaxed">{card.desc}</p>
                <div className="flex flex-wrap gap-1.5 mb-5">
                  {card.tags.map((tag) => (
                    <Badge key={tag} variant="neutral">{tag}</Badge>
                  ))}
                </div>
              </div>
              <Button variant="primary" size="md" onClick={() => setMode(card.id)} className="w-full">
                <Play className="h-3.5 w-3.5" /> Start Assessment
              </Button>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}
