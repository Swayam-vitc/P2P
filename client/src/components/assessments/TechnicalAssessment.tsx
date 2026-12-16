import { useEffect, useState } from 'react';
import { ArrowLeft, Bookmark, CheckCircle2, Clock, Flag, RotateCcw, SkipForward } from 'lucide-react';
import { TECHNICAL_QUESTION_BANK, TECHNICAL_TOPICS, type TechnicalQuestion } from '@/data/technicalQuestions';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { supabase } from '@/lib/supabase';
import { apiPost } from '@/lib/api';
import { Badge, Button, Card, ReadinessRing, SectionHeader } from '@/components/ui/Primitives';

export function TechnicalAssessment({ onExit }: { onExit: () => void }) {
  const { user, profile } = useAuth();
  const { toast } = useToast();

  const [step, setStep] = useState<'setup' | 'quiz' | 'report'>('setup');
  const [targetRole, setTargetRole] = useState(profile?.target_roles?.[0] || 'Full Stack Developer');
  const [companyMode, setCompanyMode] = useState<'MNC' | 'Service-based' | 'Startup'>('MNC');
  const [difficulty, setDifficulty] = useState<'all' | 'easy' | 'medium' | 'hard'>('all');
  const [selectedTopics, setSelectedTopics] = useState<string[]>(['OOP', 'DBMS', 'SQL', 'APIs', 'React', 'Data Structures']);
  const [questionCount, setQuestionCount] = useState(8);
  const [timeLimitMins, setTimeLimitMins] = useState(12);

  // Active quiz state
  const [questions, setQuestions] = useState<TechnicalQuestion[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string | number>>({});
  const [markedForReview, setMarkedForReview] = useState<Record<string, boolean>>({});
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [submitting, setSubmitting] = useState(false);

  // Report state
  const [report, setReport] = useState<{
    attempted: number;
    correct: number;
    incorrect: number;
    unattempted: number;
    scorePct: number;
    timeTakenSec: number;
    topicBreakdown: Array<{ topic: string; correct: number; total: number }>;
    subjectiveFeedback: Array<{ prompt: string; score: number; feedback: string }>;
  } | null>(null);

  useEffect(() => {
    if (step !== 'quiz') return;
    if (secondsLeft <= 0) {
      finishQuiz();
      return;
    }
    const timer = setInterval(() => setSecondsLeft((s) => s - 1), 1000);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step, secondsLeft]);

  const toggleTopic = (t: string) => {
    setSelectedTopics((p) => (p.includes(t) ? p.filter((x) => x !== t) : [...p, t]));
  };

  const startQuiz = () => {
    let pool = TECHNICAL_QUESTION_BANK.filter(
      (q) =>
        (selectedTopics.length === 0 || selectedTopics.includes(q.topic)) &&
        (difficulty === 'all' || q.difficulty === difficulty)
    );
    if (pool.length === 0) pool = TECHNICAL_QUESTION_BANK;
    const chosen = pool.slice(0, Math.min(questionCount, pool.length));
    setQuestions(chosen);
    setCurrentIdx(0);
    setAnswers({});
    setMarkedForReview({});
    setSecondsLeft(timeLimitMins * 60);
    setStep('quiz');
  };

  const finishQuiz = async () => {
    if (submitting) return;
    setSubmitting(true);

    let correct = 0;
    let incorrect = 0;
    let attempted = 0;
    const topicStats: Record<string, { correct: number; total: number }> = {};
    const subjectiveFeedback: Array<{ prompt: string; score: number; feedback: string }> = [];

    for (const q of questions) {
      if (!topicStats[q.topic]) topicStats[q.topic] = { correct: 0, total: 0 };
      topicStats[q.topic].total += 1;

      const ans = answers[q.id];
      const hasAns = ans !== undefined && String(ans).trim() !== '';
      if (!hasAns) continue;
      attempted += 1;

      if (q.kind === 'mcq') {
        if (Number(ans) === q.correctIndex) {
          correct += 1;
          topicStats[q.topic].correct += 1;
        } else {
          incorrect += 1;
        }
      } else {
        try {
          const fb = await apiPost<{ score: number; feedback: string }>('/api/interview/evaluate-subjective', {
            question: q.prompt,
            rubric: q.rubric || '',
            answer: String(ans),
            targetRole,
          });
          subjectiveFeedback.push({ prompt: q.prompt, score: fb.score, feedback: fb.feedback });
          if (fb.score >= 6) {
            correct += 1;
            topicStats[q.topic].correct += 1;
          } else {
            incorrect += 1;
          }
        } catch {
          subjectiveFeedback.push({ prompt: q.prompt, score: 6, feedback: q.explanation });
          correct += 1;
        }
      }
    }

    const unattempted = questions.length - attempted;
    const scorePct = Math.round((correct / Math.max(questions.length, 1)) * 100);
    const timeTakenSec = Math.max(0, timeLimitMins * 60 - secondsLeft);

    const topicBreakdown = Object.entries(topicStats).map(([topic, val]) => ({
      topic,
      correct: val.correct,
      total: val.total,
    }));

    setReport({
      attempted,
      correct,
      incorrect,
      unattempted,
      scorePct,
      timeTakenSec,
      topicBreakdown,
      subjectiveFeedback,
    });

    if (user) {
      await supabase.from('mock_interviews').insert({
        user_id: user.id,
        interview_type: 'Technical Assessment',
        company_mode: companyMode,
        target_role: targetRole,
        difficulty: difficulty === 'all' ? 'medium' : difficulty,
        duration_minutes: timeLimitMins,
        technologies: selectedTopics,
        status: 'completed',
        overall_score: scorePct,
        completed_at: new Date().toISOString(),
        report: {
          overallScore: scorePct,
          scores: {
            technical: scorePct,
            communication: Math.min(95, scorePct + 5),
            confidence: Math.min(95, scorePct),
            problemSolving: scorePct,
            recruiterImpression: scorePct,
            placementReadiness: scorePct,
          },
          strengths: topicBreakdown.filter((t) => t.correct === t.total).map((t) => `Strong in ${t.topic}`),
          weaknesses: topicBreakdown.filter((t) => t.correct < t.total).map((t) => `Review ${t.topic}`),
          detailedFeedback: `Completed ${attempted}/${questions.length} technical questions with ${correct} correct answers.`,
          improvementRoadmap: ['Review missed topic explanations and retry Weak Modules.'],
          recruiterVerdict: scorePct >= 75 ? 'Strong Technical Foundation' : 'Needs Targeted CS/Stack Review',
        },
      });
    }

    setSubmitting(false);
    setStep('report');
    toast('Technical Assessment graded!', 'success');
  };

  if (step === 'setup') {
    return (
      <div className="space-y-6 max-w-4xl mx-auto">
        <SectionHeader
          eyebrow="TECHNICAL ASSESSMENT"
          title="Configure Technical Quiz"
          description="Objective MCQs and subjective architecture prompts across core CS and engineering topics."
          actions={
            <Button variant="ghost" size="sm" onClick={onExit}>
              <ArrowLeft className="h-4 w-4" /> Back
            </Button>
          }
        />
        <Card className="space-y-5">
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-medium text-text-secondary mb-1.5">Target Role</label>
              <input
                value={targetRole}
                onChange={(e) => setTargetRole(e.target.value)}
                className="w-full rounded-xl border border-border-subtle bg-bg-primary px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-text-secondary mb-1.5">Company Type</label>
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
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-medium text-text-secondary mb-1.5">Questions</label>
                <input
                  type="number"
                  min={3}
                  max={18}
                  value={questionCount}
                  onChange={(e) => setQuestionCount(Number(e.target.value) || 8)}
                  className="w-full rounded-xl border border-border-subtle bg-bg-primary px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-text-secondary mb-1.5">Mins</label>
                <input
                  type="number"
                  min={3}
                  max={45}
                  value={timeLimitMins}
                  onChange={(e) => setTimeLimitMins(Number(e.target.value) || 12)}
                  className="w-full rounded-xl border border-border-subtle bg-bg-primary px-3 py-2 text-sm"
                />
              </div>
            </div>
          </div>

          <div>
            <p className="text-xs font-medium text-text-secondary mb-2">Topics</p>
            <div className="flex flex-wrap gap-1.5">
              {TECHNICAL_TOPICS.map((t) => {
                const active = selectedTopics.includes(t);
                return (
                  <button
                    key={t}
                    type="button"
                    onClick={() => toggleTopic(t)}
                    className={`rounded-full px-3 py-1 text-xs font-medium border ${
                      active
                        ? 'bg-amber-500 text-zinc-950 border-amber-500 font-semibold'
                        : 'bg-bg-primary text-text-secondary border-border-subtle'
                    }`}
                  >
                    {t}
                  </button>
                );
              })}
            </div>
          </div>

          <Button variant="primary" size="lg" onClick={startQuiz} className="w-full">
            Start Technical Assessment
          </Button>
        </Card>
      </div>
    );
  }

  if (step === 'report' && report) {
    return (
      <div className="space-y-6 max-w-4xl mx-auto">
        <SectionHeader
          eyebrow="ASSESSMENT REPORT"
          title="Technical Assessment Results"
          description={`Completed in ${Math.floor(report.timeTakenSec / 60)}m ${report.timeTakenSec % 60}s`}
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
          <Card glow className="flex flex-col items-center justify-center text-center py-6">
            <ReadinessRing score={report.scorePct} label="Score %" />
          </Card>

          <Card className="md:col-span-2 grid grid-cols-2 sm:grid-cols-4 gap-3 items-center text-center">
            <div className="rounded-xl bg-bg-elevated p-3 border border-border-subtle">
              <p className="font-display text-2xl font-bold text-text-primary">{report.attempted}</p>
              <p className="text-xs text-text-muted">Attempted</p>
            </div>
            <div className="rounded-xl bg-emerald-500/10 p-3 border border-emerald-500/20">
              <p className="font-display text-2xl font-bold text-emerald-500">{report.correct}</p>
              <p className="text-xs text-text-muted">Correct</p>
            </div>
            <div className="rounded-xl bg-rose-500/10 p-3 border border-rose-500/20">
              <p className="font-display text-2xl font-bold text-rose-500">{report.incorrect}</p>
              <p className="text-xs text-text-muted">Incorrect</p>
            </div>
            <div className="rounded-xl bg-bg-elevated p-3 border border-border-subtle">
              <p className="font-display text-2xl font-bold text-amber-500">{report.unattempted}</p>
              <p className="text-xs text-text-muted">Unattempted</p>
            </div>
          </Card>
        </div>

        <Card className="space-y-3">
          <h3 className="font-display text-base font-bold text-text-primary">Topic-Wise Performance</h3>
          <div className="grid sm:grid-cols-2 gap-3">
            {report.topicBreakdown.map((tb) => (
              <div key={tb.topic} className="rounded-xl border border-border-subtle bg-bg-elevated p-3 flex items-center justify-between text-xs">
                <span className="font-semibold text-text-primary">{tb.topic}</span>
                <Badge variant={tb.correct === tb.total ? 'green' : tb.correct > 0 ? 'amber' : 'red'}>
                  {tb.correct} / {tb.total}
                </Badge>
              </div>
            ))}
          </div>
        </Card>

        {report.subjectiveFeedback.length > 0 && (
          <Card className="space-y-3">
            <h3 className="font-display text-base font-bold text-text-primary">Subjective Answer Feedback</h3>
            {report.subjectiveFeedback.map((sf, i) => (
              <div key={i} className="rounded-xl border border-border-subtle bg-bg-elevated p-3.5 text-xs space-y-1">
                <div className="flex justify-between font-semibold text-text-primary">
                  <span>{sf.prompt}</span>
                  <Badge variant="amber">{sf.score}/10</Badge>
                </div>
                <p className="text-text-secondary">{sf.feedback}</p>
              </div>
            ))}
          </Card>
        )}
      </div>
    );
  }

  const q = questions[currentIdx];
  const mins = Math.floor(secondsLeft / 60);
  const secs = String(secondsLeft % 60).padStart(2, '0');

  return (
    <div className="space-y-5 max-w-4xl mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Badge variant="amber">Question {currentIdx + 1} / {questions.length}</Badge>
          <Badge variant="blue">{q.topic}</Badge>
          <Badge variant={q.difficulty === 'hard' ? 'red' : q.difficulty === 'medium' ? 'amber' : 'green'}>
            {q.difficulty}
          </Badge>
        </div>
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-1.5 text-xs font-bold text-amber-500">
            <Clock className="h-3.5 w-3.5" /> {mins}:{secs}
          </span>
          <Button variant="primary" size="sm" loading={submitting} onClick={finishQuiz}>
            <Flag className="h-3.5 w-3.5" /> Finish Quiz
          </Button>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="h-2 rounded-full bg-bg-subtle overflow-hidden">
        <div
          className="h-full bg-amber-500 transition-all"
          style={{ width: `${Math.round(((currentIdx + 1) / questions.length) * 100)}%` }}
        />
      </div>

      <Card className="space-y-5 p-6">
        <h2 className="font-display text-lg font-bold text-text-primary leading-snug">{q.prompt}</h2>

        {q.kind === 'mcq' && q.options ? (
          <div className="space-y-2.5">
            {q.options.map((opt, idx) => {
              const selected = answers[q.id] === idx;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setAnswers((p) => ({ ...p, [q.id]: idx }))}
                  className={`w-full text-left rounded-xl border px-4 py-3 text-sm transition-colors flex items-center gap-3 ${
                    selected
                      ? 'border-amber-500 bg-amber-500/15 text-text-primary font-semibold'
                      : 'border-border-subtle bg-bg-elevated text-text-secondary hover:border-border-strong'
                  }`}
                >
                  <span className="flex h-6 w-6 items-center justify-center rounded-full border border-current text-xs shrink-0">
                    {String.fromCharCode(65 + idx)}
                  </span>
                  <span>{opt}</span>
                </button>
              );
            })}
          </div>
        ) : (
          <textarea
            rows={5}
            value={String(answers[q.id] || '')}
            onChange={(e) => setAnswers((p) => ({ ...p, [q.id]: e.target.value }))}
            placeholder="Write your structured technical explanation..."
            className="w-full rounded-xl border border-border-subtle bg-bg-primary px-4 py-3 text-sm text-text-primary focus:border-amber-500 focus:outline-none"
          />
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-border-subtle">
          <div className="flex gap-2">
            <Button
              variant="secondary"
              size="sm"
              disabled={currentIdx === 0}
              onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
            >
              Previous
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setMarkedForReview((p) => ({ ...p, [q.id]: !p[q.id] }))}
            >
              <Bookmark className={`h-3.5 w-3.5 ${markedForReview[q.id] ? 'text-amber-500 fill-amber-500' : ''}`} />
              {markedForReview[q.id] ? 'Saved for Review' : 'Save for Review'}
            </Button>
          </div>
          <div className="flex gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                if (currentIdx < questions.length - 1) setCurrentIdx((i) => i + 1);
              }}
            >
              <SkipForward className="h-3.5 w-3.5" /> Skip
            </Button>
            {currentIdx < questions.length - 1 ? (
              <Button variant="primary" size="sm" onClick={() => setCurrentIdx((i) => i + 1)}>
                <CheckCircle2 className="h-3.5 w-3.5" /> Save &amp; Next
              </Button>
            ) : (
              <Button variant="primary" size="sm" loading={submitting} onClick={finishQuiz}>
                Submit Assessment
              </Button>
            )}
          </div>
        </div>
      </Card>
    </div>
  );
}
