import { useEffect, useState } from 'react';
import Editor from '@monaco-editor/react';
import {
  ArrowLeft,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Code2,
  Play,
  Send,
  XCircle,
} from 'lucide-react';
import { DSA_PROBLEM_BANK, type DsaProblem } from '@/data/dsaProblems';
import { useAuth } from '@/contexts/AuthContext';
import { useTheme } from '@/contexts/ThemeContext';
import { useToast } from '@/contexts/ToastContext';
import { supabase } from '@/lib/supabase';
import { apiPost } from '@/lib/api';
import { Badge, Button, Card, SectionHeader } from '@/components/ui/Primitives';

interface DsaReview {
  time_complexity: string;
  space_complexity: string;
  correctness_notes: string;
  optimisation_suggestions: string;
  score: number;
}

export function DsaAssessment({ onExit }: { onExit: () => void }) {
  const { user } = useAuth();
  const { theme } = useTheme();
  const { toast } = useToast();

  const [step, setStep] = useState<'setup' | 'welcome' | 'arena'>('setup');
  const [difficulty, setDifficulty] = useState<'all' | 'Easy' | 'Medium' | 'Hard'>('all');
  const [topicFilter, setTopicFilter] = useState('all');
  const [companyMode, setCompanyMode] = useState<'MNC' | 'Service-based' | 'Startup'>('MNC');
  const [durationMins, setDurationMins] = useState(45);
  const [language, setLanguage] = useState<'python' | 'javascript'>('python');

  const [problems, setProblems] = useState<DsaProblem[]>(DSA_PROBLEM_BANK);
  const [problemIdx, setProblemIdx] = useState(0);
  const [code, setCode] = useState(DSA_PROBLEM_BANK[0].starterCode.python);
  const [customStdin, setCustomStdin] = useState(DSA_PROBLEM_BANK[0].testCases[0].input);
  const [showHints, setShowHints] = useState(false);

  const [secondsLeft, setSecondsLeft] = useState(45 * 60);
  const [running, setRunning] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [consoleOut, setConsoleOut] = useState('');
  const [consoleErr, setConsoleErr] = useState('');
  const [testResults, setTestResults] = useState<Array<{ idx: number; hidden: boolean; passed: boolean; expected: string; actual: string }>>([]);
  const [review, setReview] = useState<DsaReview | null>(null);
  const [attempts, setAttempts] = useState(0);
  const [submissionHistory, setSubmissionHistory] = useState<Array<{ problemTitle: string; status: string; passed: number; total: number; time: string }>>([]);

  useEffect(() => {
    if (step !== 'arena') return;
    const t = setInterval(() => setSecondsLeft((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(t);
  }, [step]);

  const currentProblem = problems[problemIdx];

  const selectProblem = (idx: number, lang = language) => {
    const p = problems[idx];
    setProblemIdx(idx);
    setCode(p.starterCode[lang] || p.starterCode.python);
    setCustomStdin(p.testCases[0]?.input || '');
    setTestResults([]);
    setReview(null);
    setConsoleOut('');
    setConsoleErr('');
  };

  const launchSetup = () => {
    let pool = DSA_PROBLEM_BANK.filter(
      (p) =>
        (difficulty === 'all' || p.difficulty === difficulty) &&
        (topicFilter === 'all' || p.topics.includes(topicFilter))
    );
    if (pool.length === 0) pool = DSA_PROBLEM_BANK;
    setProblems(pool);
    setProblemIdx(0);
    setCode(pool[0].starterCode[language] || pool[0].starterCode.python);
    setCustomStdin(pool[0].testCases[0]?.input || '');
    setSecondsLeft(durationMins * 60);
    setStep('welcome');
  };

  const handleRunCode = async () => {
    setRunning(true);
    setConsoleOut('');
    setConsoleErr('');
    try {
      const res = await apiPost<{ stdout: string; stderr: string }>('/api/interview/execute', {
        language,
        code,
        stdin: customStdin,
      });
      setConsoleOut(res.stdout || '(no stdout)');
      setConsoleErr(res.stderr || '');
    } catch (err: any) {
      setConsoleErr(err.message || 'Execution service unreachable');
    } finally {
      setRunning(false);
    }
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    setAttempts((a) => a + 1);
    setTestResults([]);
    setReview(null);

    const results: Array<{ idx: number; hidden: boolean; passed: boolean; expected: string; actual: string }> = [];
    for (let i = 0; i < currentProblem.testCases.length; i++) {
      const tc = currentProblem.testCases[i];
      try {
        const res = await apiPost<{ stdout: string; stderr: string }>('/api/interview/execute', {
          language,
          code,
          stdin: tc.input,
        });
        const actual = (res.stdout || '').trim();
        const passed = !res.stderr && actual === tc.expectedOutput.trim();
        results.push({ idx: i + 1, hidden: Boolean(tc.hidden), passed, expected: tc.expectedOutput, actual: res.stderr ? `Error: ${res.stderr}` : actual });
      } catch (err: any) {
        results.push({ idx: i + 1, hidden: Boolean(tc.hidden), passed: false, expected: tc.expectedOutput, actual: err.message });
      }
    }

    setTestResults(results);
    const passedCount = results.filter((r) => r.passed).length;
    const totalCount = results.length;
    const accepted = passedCount === totalCount;

    try {
      const rev = await apiPost<DsaReview>('/api/interview/dsa-review', {
        title: currentProblem.title,
        language,
        code,
        expectedTime: currentProblem.expectedTimeComplexity,
        expectedSpace: currentProblem.expectedSpaceComplexity,
        passedCount,
        totalCount,
      });
      setReview(rev);
    } catch {
      // ignore
    }

    setSubmissionHistory((prev) => [
      {
        problemTitle: currentProblem.title,
        status: accepted ? 'Accepted' : 'Wrong Answer / Partial',
        passed: passedCount,
        total: totalCount,
        time: new Date().toLocaleTimeString(),
      },
      ...prev,
    ]);

    if (user) {
      await supabase.from('code_submissions').insert({
        user_id: user.id,
        language,
        code,
        stdin: currentProblem.testCases[0]?.input || '',
        stdout: `${passedCount}/${totalCount} test cases passed`,
        status: accepted ? 'accepted' : 'rejected',
      });
    }

    toast(accepted ? `Accepted! Passed ${passedCount}/${totalCount} test cases.` : `Passed ${passedCount}/${totalCount} test cases.`, accepted ? 'success' : 'warning');
    setSubmitting(false);
  };

  if (step === 'setup') {
    return (
      <div className="space-y-6 max-w-3xl mx-auto">
        <SectionHeader
          eyebrow="DSA CODING ASSESSMENT"
          title="Configure Coding Session"
          description="LeetCode-style problem solving with visible & hidden test cases, Piston sandbox execution, and time/space complexity review."
          actions={
            <Button variant="ghost" size="sm" onClick={onExit}>
              <ArrowLeft className="h-4 w-4" /> Back
            </Button>
          }
        />
        <Card className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-text-secondary mb-1.5">Difficulty</label>
              <select value={difficulty} onChange={(e) => setDifficulty(e.target.value as any)} className="w-full rounded-xl border border-border-subtle bg-bg-primary px-3 py-2 text-sm">
                <option value="all">Mixed</option>
                <option value="Easy">Easy</option>
                <option value="Medium">Medium</option>
                <option value="Hard">Hard</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-text-secondary mb-1.5">Topic</label>
              <select value={topicFilter} onChange={(e) => setTopicFilter(e.target.value)} className="w-full rounded-xl border border-border-subtle bg-bg-primary px-3 py-2 text-sm">
                <option value="all">All Topics</option>
                <option value="Array">Array</option>
                <option value="Hash Table">Hash Table</option>
                <option value="String">String</option>
                <option value="Binary Search">Binary Search</option>
                <option value="Dynamic Programming">Dynamic Programming</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-text-secondary mb-1.5">Company Style</label>
              <select value={companyMode} onChange={(e) => setCompanyMode(e.target.value as any)} className="w-full rounded-xl border border-border-subtle bg-bg-primary px-3 py-2 text-sm">
                <option value="MNC">MNC</option>
                <option value="Service-based">Service-based</option>
                <option value="Startup">Startup</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-text-secondary mb-1.5">Language &amp; Duration</label>
              <div className="grid grid-cols-2 gap-2">
                <select value={language} onChange={(e) => setLanguage(e.target.value as any)} className="rounded-xl border border-border-subtle bg-bg-primary px-2.5 py-2 text-sm">
                  <option value="python">Python 3</option>
                  <option value="javascript">JavaScript</option>
                </select>
                <input type="number" min={15} max={90} value={durationMins} onChange={(e) => setDurationMins(Number(e.target.value) || 45)} className="rounded-xl border border-border-subtle bg-bg-primary px-2.5 py-2 text-sm" />
              </div>
            </div>
          </div>
          <Button variant="primary" size="lg" onClick={launchSetup} className="w-full">
            Continue to Instructions
          </Button>
        </Card>
      </div>
    );
  }

  if (step === 'welcome') {
    return (
      <div className="space-y-6 max-w-2xl mx-auto">
        <Card glow className="space-y-4 p-7">
          <Badge variant="amber">DSA CODING ASSESSMENT • {companyMode}</Badge>
          <h2 className="font-display text-2xl font-bold text-text-primary">Session Instructions</h2>
          <ul className="space-y-2 text-sm text-text-secondary">
            <li>• You have <strong>{durationMins} minutes</strong> to solve {problems.length} curated DSA problem(s).</li>
            <li>• Code runs safely inside the remote Piston sandbox—never on your local server.</li>
            <li>• Use <strong>Run Code</strong> to test custom stdin, and <strong>Submit Solution</strong> to run all visible &amp; hidden test cases plus time/space complexity review.</li>
          </ul>
          <div className="flex gap-3 pt-2">
            <Button variant="secondary" onClick={() => setStep('setup')}>Back</Button>
            <Button variant="primary" onClick={() => setStep('arena')}>Start Coding Arena</Button>
          </div>
        </Card>
      </div>
    );
  }

  const mins = Math.floor(secondsLeft / 60);
  const secs = String(secondsLeft % 60).padStart(2, '0');

  return (
    <div className="space-y-4">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {problems.map((p, idx) => (
            <button
              key={p.id}
              type="button"
              onClick={() => selectProblem(idx)}
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold border ${
                idx === problemIdx
                  ? 'bg-amber-500 text-zinc-950 border-amber-500'
                  : 'bg-bg-elevated text-text-secondary border-border-subtle'
              }`}
            >
              {idx + 1}. {p.title}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2.5">
          <span className="text-xs text-text-muted">Attempts: {attempts}</span>
          <span className="inline-flex items-center gap-1.5 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-1.5 text-xs font-bold text-amber-500">
            <Clock className="h-3.5 w-3.5" /> {mins}:{secs}
          </span>
          <Button variant="secondary" size="sm" onClick={onExit}>Exit Arena</Button>
        </div>
      </div>

      {/* Split LeetCode-style Arena */}
      <div className="grid lg:grid-cols-12 gap-4 items-start">
        {/* Problem Statement Panel */}
        <Card className="lg:col-span-5 space-y-4 max-h-[680px] overflow-y-auto">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-xl font-bold text-text-primary">{currentProblem.title}</h2>
            <Badge variant={currentProblem.difficulty === 'Hard' ? 'red' : currentProblem.difficulty === 'Medium' ? 'amber' : 'green'}>
              {currentProblem.difficulty}
            </Badge>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {currentProblem.topics.map((t) => <Badge key={t} variant="blue">{t}</Badge>)}
          </div>

          <p className="text-sm text-text-secondary leading-relaxed">{currentProblem.statement}</p>

          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-text-muted">Examples</p>
            {currentProblem.examples.map((ex, i) => (
              <div key={i} className="rounded-xl bg-bg-elevated border border-border-subtle p-3 text-xs font-mono space-y-1">
                <p><strong className="text-text-primary">Input:</strong> {ex.input}</p>
                <p><strong className="text-text-primary">Output:</strong> {ex.output}</p>
                {ex.explanation && <p className="text-text-muted font-sans">{ex.explanation}</p>}
              </div>
            ))}
          </div>

          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-text-muted mb-1">Constraints</p>
            <ul className="list-disc list-inside text-xs text-text-secondary space-y-0.5">
              {currentProblem.constraints.map((c, i) => <li key={i}>{c}</li>)}
            </ul>
          </div>

          <div className="rounded-xl bg-bg-subtle/60 p-3 text-xs font-mono text-amber-400">
            {currentProblem.signature}
          </div>

          <div>
            <button
              type="button"
              onClick={() => setShowHints((v) => !v)}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-500"
            >
              {showHints ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
              {showHints ? 'Hide Hints' : `Show Hints (${currentProblem.hints.length})`}
            </button>
            {showHints && (
              <ul className="mt-2 space-y-1 text-xs text-text-secondary">
                {currentProblem.hints.map((h, i) => <li key={i}>• {h}</li>)}
              </ul>
            )}
          </div>

          {submissionHistory.length > 0 && (
            <div className="pt-3 border-t border-border-subtle space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-text-muted">Submission History</p>
              {submissionHistory.slice(0, 4).map((sh, i) => (
                <div key={i} className="flex items-center justify-between text-xs rounded-lg bg-bg-elevated px-3 py-2 border border-border-subtle">
                  <span className={sh.status === 'Accepted' ? 'text-emerald-400 font-semibold' : 'text-rose-400 font-semibold'}>
                    {sh.status}
                  </span>
                  <span className="text-text-muted">{sh.passed}/{sh.total} • {sh.time}</span>
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* Code Editor + Console + Test Cases */}
        <Card className="lg:col-span-7 p-0 overflow-hidden flex flex-col h-[680px]">
          <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 border-b border-border-subtle bg-bg-elevated">
            <div className="flex items-center gap-2">
              <Code2 className="h-4 w-4 text-amber-500" />
              <select
                value={language}
                onChange={(e) => {
                  const nextLang = e.target.value as 'python' | 'javascript';
                  setLanguage(nextLang);
                  setCode(currentProblem.starterCode[nextLang] || '');
                }}
                className="rounded-lg border border-border-subtle bg-bg-primary px-2.5 py-1 text-xs font-semibold"
              >
                <option value="python">Python 3</option>
                <option value="javascript">JavaScript (Node)</option>
              </select>
            </div>
            <div className="flex gap-2">
              <Button variant="secondary" size="sm" loading={running} onClick={handleRunCode}>
                <Play className="h-3.5 w-3.5" /> Run Code
              </Button>
              <Button variant="primary" size="sm" loading={submitting} onClick={handleSubmit}>
                <Send className="h-3.5 w-3.5" /> Submit Solution
              </Button>
            </div>
          </div>

          <div className="flex-1 min-h-0">
            <Editor
              height="100%"
              language={language}
              theme={theme === 'dark' ? 'vs-dark' : 'light'}
              value={code}
              onChange={(val) => setCode(val || '')}
              options={{ minimap: { enabled: false }, fontSize: 13, scrollBeyondLastLine: false }}
            />
          </div>

          <div className="border-t border-border-subtle bg-bg-elevated p-3.5 space-y-3 max-h-64 overflow-y-auto text-xs">
            <div className="flex flex-col sm:flex-row gap-2">
              <textarea
                rows={2}
                value={customStdin}
                onChange={(e) => setCustomStdin(e.target.value)}
                placeholder="Custom stdin..."
                className="flex-1 rounded-lg border border-border-subtle bg-bg-primary p-2 font-mono text-[11px]"
              />
            </div>

            {(consoleOut || consoleErr) && (
              <pre className="rounded-lg bg-bg-primary p-2.5 border border-border-subtle font-mono text-[11px] overflow-x-auto">
                {consoleOut && <span className="text-emerald-400">{consoleOut}</span>}
                {consoleErr && <span className="text-rose-400">{consoleErr}</span>}
              </pre>
            )}

            {testResults.length > 0 && (
              <div className="space-y-1.5">
                <p className="font-semibold text-text-primary">
                  Test Case Results ({testResults.filter((r) => r.passed).length}/{testResults.length} Passed)
                </p>
                <div className="grid sm:grid-cols-3 gap-2">
                  {testResults.map((tr) => (
                    <div
                      key={tr.idx}
                      className={`rounded-lg border p-2 flex items-center justify-between ${
                        tr.passed ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-400' : 'border-rose-500/35 bg-rose-500/10 text-rose-400'
                      }`}
                    >
                      <span>{tr.hidden ? `Hidden #${tr.idx}` : `Sample #${tr.idx}`}</span>
                      {tr.passed ? <CheckCircle2 className="h-3.5 w-3.5" /> : <XCircle className="h-3.5 w-3.5" />}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {review && (
              <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-3 space-y-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold text-amber-500">Complexity &amp; Code Analysis</span>
                  <div className="flex gap-2">
                    <Badge variant="blue">Time: {review.time_complexity}</Badge>
                    <Badge variant="blue">Space: {review.space_complexity}</Badge>
                    <Badge variant="amber">Score: {review.score}/100</Badge>
                  </div>
                </div>
                <p className="text-text-secondary">{review.correctness_notes}</p>
                <p className="text-text-muted">{review.optimisation_suggestions}</p>
              </div>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
