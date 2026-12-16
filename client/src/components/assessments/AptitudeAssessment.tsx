import { useEffect, useState } from 'react';
import { ArrowLeft, Bookmark, Clock, Flag, RotateCcw } from 'lucide-react';
import {
  APTITUDE_QUESTION_BANK,
  APTITUDE_SYLLABUS,
  type AptitudeCategory,
  type AptitudeQuestion,
} from '@/data/aptitudeQuestions';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { supabase } from '@/lib/supabase';
import { Badge, Button, Card, ReadinessRing, SectionHeader } from '@/components/ui/Primitives';

export function AptitudeAssessment({ onExit }: { onExit: () => void }) {
  const { user } = useAuth();
  const { toast } = useToast();

  const [step, setStep] = useState<'setup' | 'quiz' | 'report'>('setup');
  const [category, setCategory] = useState<'all' | AptitudeCategory>('all');
  const [difficulty, setDifficulty] = useState<'all' | 'easy' | 'medium' | 'hard'>('all');
  const [companyMode, setCompanyMode] = useState<'MNC' | 'Service-based' | 'Startup'>('MNC');
  const [questionCount, setQuestionCount] = useState(10);

  // Active quiz state (1 minute per question default)
  const [questions, setQuestions] = useState<AptitudeQuestion[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [marked, setMarked] = useState<Record<string, boolean>>({});
  const [questionSeconds, setQuestionSeconds] = useState(60);
  const [timePerQuestion, setTimePerQuestion] = useState<Record<string, number>>({});

  const [report, setReport] = useState<{
    score: number;
    correct: number;
    total: number;
    accuracy: number;
    avgSec: number;
    categoryScores: Array<{ category: string; correct: number; total: number }>;
    weakModules: string[];
    strongModules: string[];
  } | null>(null);

  useEffect(() => {
    if (step !== 'quiz') return;
    const timer = setInterval(() => {
      setQuestionSeconds((s) => {
        if (s <= 1) {
          // Auto-submit / advance when 1 minute ends
          const curQ = questions[currentIdx];
          if (curQ) {
            setTimePerQuestion((tp) => ({ ...tp, [curQ.id]: (tp[curQ.id] || 0) + 60 }));
          }
          if (currentIdx < questions.length - 1) {
            setCurrentIdx((i) => i + 1);
            return 60;
          } else {
            finishQuiz();
            return 0;
          }
        }
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step, currentIdx, questions.length]);

  const startQuiz = () => {
    let pool = APTITUDE_QUESTION_BANK.filter(
      (q) =>
        (category === 'all' || q.category === category) &&
        (difficulty === 'all' || q.difficulty === difficulty)
    );
    if (pool.length === 0) pool = APTITUDE_QUESTION_BANK;
    const chosen = pool.slice(0, Math.min(questionCount, pool.length));
    setQuestions(chosen);
    setCurrentIdx(0);
    setAnswers({});
    setMarked({});
    setTimePerQuestion({});
    setQuestionSeconds(60);
    setStep('quiz');
  };

  const goToQuestion = (nextIdx: number) => {
    const curQ = questions[currentIdx];
    if (curQ) {
      const elapsed = 60 - questionSeconds;
      setTimePerQuestion((tp) => ({ ...tp, [curQ.id]: (tp[curQ.id] || 0) + elapsed }));
    }
    setCurrentIdx(nextIdx);
    setQuestionSeconds(60);
  };

  const finishQuiz = async () => {
    let correct = 0;
    const catMap: Record<string, { correct: number; total: number }> = {};
    const modMap: Record<string, { correct: number; total: number }> = {};

    questions.forEach((q) => {
      if (!catMap[q.category]) catMap[q.category] = { correct: 0, total: 0 };
      if (!modMap[q.module]) modMap[q.module] = { correct: 0, total: 0 };
      catMap[q.category].total += 1;
      modMap[q.module].total += 1;

      const userAns = (answers[q.id] || '').trim().toLowerCase();
      if (userAns && userAns === q.correctAnswer.trim().toLowerCase()) {
        correct += 1;
        catMap[q.category].correct += 1;
        modMap[q.module].correct += 1;
      }
    });

    const total = questions.length;
    const accuracy = Math.round((correct / Math.max(total, 1)) * 100);
    const totalSec = Object.values(timePerQuestion).reduce((a, b) => a + b, 0) + (60 - questionSeconds);
    const avgSec = Math.round(totalSec / Math.max(total, 1));

    const categoryScores = Object.entries(catMap).map(([cat, val]) => ({
      category: cat,
      correct: val.correct,
      total: val.total,
    }));
    const weakModules = Object.entries(modMap)
      .filter(([, v]) => v.correct < v.total)
      .map(([m]) => m);
    const strongModules = Object.entries(modMap)
      .filter(([, v]) => v.correct === v.total)
      .map(([m]) => m);

    setReport({ score: accuracy, correct, total, accuracy, avgSec, categoryScores, weakModules, strongModules });

    if (user) {
      await supabase.from('mock_interviews').insert({
        user_id: user.id,
        interview_type: 'Aptitude Assessment',
        company_mode: companyMode,
        target_role: 'Placement Aptitude',
        difficulty: difficulty === 'all' ? 'medium' : difficulty,
        duration_minutes: total,
        technologies: [category === 'all' ? 'Quant + Logical + Verbal' : category],
        status: 'completed',
        overall_score: accuracy,
        completed_at: new Date().toISOString(),
        report: {
          overallScore: accuracy,
          scores: {
            technical: accuracy,
            communication: accuracy,
            confidence: accuracy,
            problemSolving: accuracy,
            recruiterImpression: accuracy,
            placementReadiness: accuracy,
          },
          strengths: strongModules.map((m) => `Strong in ${m}`),
          weaknesses: weakModules.map((m) => `Practice ${m}`),
          detailedFeedback: `Scored ${correct}/${total} (${accuracy}%) with ~${avgSec}s average per question.`,
          improvementRoadmap: weakModules.slice(0, 3).map((m) => `Drill 10 timed questions in ${m}`),
          recruiterVerdict: accuracy >= 70 ? 'Clears Typical Campus OA Cutoff' : 'Needs Timed Speed Practice',
        },
      });
    }

    setStep('report');
    toast('Aptitude Assessment completed!', 'success');
  };

  if (step === 'setup') {
    return (
      <div className="space-y-6 max-w-4xl mx-auto">
        <SectionHeader
          eyebrow="TIMED APTITUDE ENGINE"
          title="Configure Aptitude Assessment"
          description="1-minute per question timer with auto-advance across Quantitative Aptitude, Logical Reasoning, and Verbal Ability."
          actions={
            <Button variant="ghost" size="sm" onClick={onExit}>
              <ArrowLeft className="h-4 w-4" /> Back
            </Button>
          }
        />

        <Card className="space-y-5">
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-medium text-text-secondary mb-1.5">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as any)}
                className="w-full rounded-xl border border-border-subtle bg-bg-primary px-3 py-2 text-sm"
              >
                <option value="all">All Categories</option>
                <option value="Quantitative Aptitude">Quantitative Aptitude (19 modules)</option>
                <option value="Logical Reasoning">Logical Reasoning (14 modules)</option>
                <option value="Verbal Ability">Verbal Ability (9 modules)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-text-secondary mb-1.5">Company Mode</label>
              <select
                value={companyMode}
                onChange={(e) => setCompanyMode(e.target.value as any)}
                className="w-full rounded-xl border border-border-subtle bg-bg-primary px-3 py-2 text-sm"
              >
                <option value="MNC">MNC</option>
                <option value="Service-based">Service-based</option>
                <option value="Startup">Startup</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-text-secondary mb-1.5">Difficulty</label>
              <select
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value as any)}
                className="w-full rounded-xl border border-border-subtle bg-bg-primary px-3 py-2 text-sm"
              >
                <option value="all">Mixed</option>
                <option value="easy">Easy</option>
                <option value="medium">Medium</option>
                <option value="hard">Hard</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-text-secondary mb-1.5">Questions (1 min each)</label>
              <input
                type="number"
                min={3}
                max={19}
                value={questionCount}
                onChange={(e) => setQuestionCount(Number(e.target.value) || 10)}
                className="w-full rounded-xl border border-border-subtle bg-bg-primary px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="rounded-xl border border-border-subtle bg-bg-elevated p-4 space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-amber-500">Covered Syllabus Modules</p>
            <div className="grid sm:grid-cols-3 gap-3 text-[11px] text-text-secondary">
              {(Object.entries(APTITUDE_SYLLABUS) as Array<[AptitudeCategory, string[]]>).map(([cat, mods]) => (
                <div key={cat}>
                  <p className="font-semibold text-text-primary mb-1">{cat} ({mods.length})</p>
                  <p className="line-clamp-3">{mods.join(', ')}</p>
                </div>
              ))}
            </div>
          </div>

          <Button variant="primary" size="lg" onClick={startQuiz} className="w-full">
            Start Timed Aptitude Test
          </Button>
        </Card>
      </div>
    );
  }

  if (step === 'report' && report) {
    return (
      <div className="space-y-6 max-w-4xl mx-auto">
        <SectionHeader
          eyebrow="APTITUDE SCORECARD"
          title="Aptitude Performance Report"
          description={`Accuracy ${report.accuracy}% • ~${report.avgSec}s average per question`}
          actions={
            <div className="flex gap-2">
              <Button variant="secondary" size="sm" onClick={() => setStep('setup')}>
                <RotateCcw className="h-4 w-4" /> Retake
              </Button>
              <Button variant="primary" size="sm" onClick={onExit}>
                All Assessments
              </Button>
            </div>
          }
        />

        <div className="grid md:grid-cols-3 gap-6">
          <Card glow className="flex flex-col items-center justify-center py-6">
            <ReadinessRing score={report.accuracy} label="Accuracy %" />
          </Card>
          <Card className="md:col-span-2 space-y-3">
            <h3 className="font-display text-base font-bold text-text-primary">Category-Wise Breakdown</h3>
            {report.categoryScores.map((cs) => (
              <div key={cs.category} className="flex items-center justify-between rounded-xl border border-border-subtle bg-bg-elevated p-3 text-xs">
                <span className="font-semibold text-text-primary">{cs.category}</span>
                <Badge variant={cs.correct === cs.total ? 'green' : 'amber'}>{cs.correct} / {cs.total}</Badge>
              </div>
            ))}
          </Card>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <Card className="space-y-2">
            <h3 className="font-display text-sm font-bold text-emerald-500">Strong Modules</h3>
            <div className="flex flex-wrap gap-1.5">
              {report.strongModules.length > 0 ? report.strongModules.map((m) => <Badge key={m} variant="green">{m}</Badge>) : <span className="text-xs text-text-muted">Keep practicing!</span>}
            </div>
          </Card>
          <Card className="space-y-2">
            <h3 className="font-display text-sm font-bold text-rose-400">Recommended Modules to Practise Next</h3>
            <div className="flex flex-wrap gap-1.5">
              {report.weakModules.length > 0 ? report.weakModules.map((m) => <Badge key={m} variant="red">{m}</Badge>) : <span className="text-xs text-emerald-400">No weak modules in this set!</span>}
            </div>
          </Card>
        </div>
      </div>
    );
  }

  const q = questions[currentIdx];

  return (
    <div className="grid lg:grid-cols-12 gap-6 max-w-6xl mx-auto">
      <div className="lg:col-span-8 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Badge variant="amber">Q {currentIdx + 1} / {questions.length}</Badge>
            <Badge variant="blue">{q.category}</Badge>
            <Badge variant="neutral">{q.module}</Badge>
          </div>
          <span className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold ${
            questionSeconds <= 15 ? 'border-rose-500/40 bg-rose-500/15 text-rose-400' : 'border-amber-500/30 bg-amber-500/10 text-amber-500'
          }`}>
            <Clock className="h-3.5 w-3.5" /> 0:{String(questionSeconds).padStart(2, '0')}
          </span>
        </div>

        <Card className="space-y-5 p-6">
          <h2 className="font-display text-lg font-bold text-text-primary">{q.prompt}</h2>

          {q.kind === 'mcq' && q.options ? (
            <div className="space-y-2.5">
              {q.options.map((opt) => {
                const selected = answers[q.id] === opt;
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setAnswers((p) => ({ ...p, [q.id]: opt }))}
                    className={`w-full text-left rounded-xl border px-4 py-3 text-sm transition-colors ${
                      selected
                        ? 'border-amber-500 bg-amber-500/15 text-text-primary font-semibold'
                        : 'border-border-subtle bg-bg-elevated text-text-secondary hover:border-border-strong'
                    }`}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>
          ) : (
            <input
              type="text"
              value={answers[q.id] || ''}
              onChange={(e) => setAnswers((p) => ({ ...p, [q.id]: e.target.value }))}
              placeholder="Enter numerical answer..."
              className="w-full rounded-xl border border-border-subtle bg-bg-primary px-4 py-3 text-sm"
            />
          )}

          <div className="flex flex-wrap justify-between gap-2 pt-3 border-t border-border-subtle">
            <div className="flex gap-2">
              <Button variant="secondary" size="sm" disabled={currentIdx === 0} onClick={() => goToQuestion(currentIdx - 1)}>
                Previous
              </Button>
              <Button variant="ghost" size="sm" onClick={() => setMarked((p) => ({ ...p, [q.id]: !p[q.id] }))}>
                <Bookmark className={`h-3.5 w-3.5 ${marked[q.id] ? 'text-amber-500 fill-amber-500' : ''}`} />
                Mark
              </Button>
            </div>
            {currentIdx < questions.length - 1 ? (
              <Button variant="primary" size="sm" onClick={() => goToQuestion(currentIdx + 1)}>
                Save &amp; Next
              </Button>
            ) : (
              <Button variant="primary" size="sm" onClick={finishQuiz}>
                <Flag className="h-3.5 w-3.5" /> Submit Test
              </Button>
            )}
          </div>
        </Card>
      </div>

      {/* Answer Palette */}
      <Card className="lg:col-span-4 h-fit space-y-4">
        <h3 className="font-display text-sm font-bold text-text-primary">Question Palette</h3>
        <div className="grid grid-cols-5 gap-2">
          {questions.map((item, idx) => {
            const isCurrent = idx === currentIdx;
            const isAnswered = Boolean((answers[item.id] || '').trim());
            const isMarked = Boolean(marked[item.id]);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => goToQuestion(idx)}
                className={`h-9 rounded-lg text-xs font-bold border transition-colors ${
                  isCurrent
                    ? 'border-amber-500 bg-amber-500 text-zinc-950'
                    : isMarked
                    ? 'border-amber-500/50 bg-amber-500/20 text-amber-400'
                    : isAnswered
                    ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-400'
                    : 'border-border-subtle bg-bg-elevated text-text-muted'
                }`}
              >
                {idx + 1}
              </button>
            );
          })}
        </div>
        <div className="text-[11px] text-text-muted space-y-1 pt-2 border-t border-border-subtle">
          <p>• Amber Fill: Current Question</p>
          <p>• Green: Answered • Amber Tint: Marked</p>
          <p>• Auto-advances when 1:00 timer ends</p>
        </div>
      </Card>
    </div>
  );
}
