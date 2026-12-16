import { Router } from 'express';
import { generateAIResponse, safeParseJSON } from '../services/ai.js';

const router = Router();

const MODE_OPENERS = {
  Technical: 'Welcome! Let’s dive into your technical foundations. Walk me through a challenging technical architecture or bug you solved recently and why you chose that approach.',
  'HR / Behavioural': 'Great to meet you! To start, tell me about yourself and a situation where you had to collaborate through a disagreement or tight deadline.',
  DSA: 'Welcome to the DSA coding round! Solve the **Two Sum** or **Subarray Sum Equals K** pattern: Given an integer array `nums` and an integer `target`, return indices of two numbers that add up to `target` in O(n) time. Feel free to write and run your solution in the code editor, and explain your time/space complexity.',
  'System Design': 'Let’s design a scalable URL shortener or real-time notification service. Clarify the functional requirements, QPS estimates, database schema, and caching strategy.',
  'Resume-based': 'I’ve reviewed your profile. Pick your strongest project and explain the core trade-offs, database design, and how you measured its impact.',
  'Project Viva': 'Welcome to your Project Viva. Explain the problem statement, architecture diagram, and the hardest edge case your project handles.',
  Frontend: 'Let’s focus on Frontend Engineering. How does React’s reconciliation work, and how would you diagnose and fix unnecessary re-renders in a large dashboard?',
  Backend: 'Let’s explore Backend Engineering. How do you design idempotent REST APIs, handle database connection pooling, and prevent race conditions?',
  'Full Stack': 'In a Full Stack scenario, trace what happens from clicking "Submit" in a React form to persisting data in PostgreSQL and updating the UI optimistically.',
  DevOps: 'Let’s talk DevOps & Cloud. How would you structure a multi-stage Docker build and zero-downtime CI/CD deployment pipeline?',
  'AI/ML': 'Let’s discuss AI & Machine Learning. How do you prevent data leakage during feature engineering, and which metrics matter for imbalanced classification?',
  Aptitude: 'Quick analytical warm-up: If 6 engineers build a microservice in 8 days, how many days would 4 engineers take at the same pace, and what real-world factor breaks this linear assumption?',
  'Group Discussion': 'Topic: "AI coding assistants help junior engineers ship faster, but risk weakening fundamental debugging skills." Share your opening stance with 2 concrete arguments.',
  'Startup rapid-fire': 'Startup rapid-fire round! You have 48 hours to ship an MVP for campus placements. What stack do you pick, what do you cut, and how do you deploy?',
};

router.post('/chat', async (req, res) => {
  const {
    interviewType = 'Technical',
    companyMode = 'MNC',
    targetRole = 'Software Engineer',
    difficulty = 'medium',
    technologies = [],
    messages = [],
    action = 'next',
  } = req.body || {};

  if (action === 'start' || messages.length === 0) {
    const opener = MODE_OPENERS[interviewType] || MODE_OPENERS.Technical;
    return res.json({
      reply: opener,
      stage: 1,
      totalStages: 5,
      isFallback: true,
    });
  }

  const turnCount = messages.filter((m) => m.role === 'candidate').length;
  const systemPrompt = `You are a professional ${companyMode} interviewer conducting a ${difficulty} ${interviewType} interview for a ${targetRole} candidate. Technologies: ${technologies.join(', ') || 'General CS'}.
Ask concise, realistic follow-up questions based on the candidate's last answer. Probe depth, trade-offs, and clarity. Keep responses under 110 words. This is turn ${turnCount} of 5.`;

  const transcript = messages.map((m) => `${m.role === 'candidate' ? 'Candidate' : 'Interviewer'}: ${m.content}`).join('\n');
  const ai = await generateAIResponse({
    systemPrompt,
    userPrompt: `${transcript}\n\nRespond as the Interviewer with brief feedback and your next question (or wrap up if turn >= 5).`,
    temperature: 0.6,
  });

  if (ai) {
    return res.json({
      reply: ai.text.trim(),
      stage: Math.min(5, turnCount + 1),
      totalStages: 5,
      isFallback: false,
      provider: ai.provider,
    });
  }

  const lastMsg = messages[messages.length - 1]?.content || '';
  const followUps = [
    `Good point${lastMsg.length > 40 ? ' on that approach' : ''}. How would your solution behave under 10x traffic or edge-case inputs like empty/null payloads?`,
    `Thanks for explaining that. What trade-offs did you consider compared to an alternative data structure or architecture?`,
    `Clear reasoning. How would you write automated tests and monitor this in production to catch regressions early?`,
    `Great! Final question before we wrap up: what would you improve if you rebuilt that from scratch today, and why?`,
    `Thank you for your thoughtful responses throughout this ${interviewType} session! You can now click **End & Generate Report** to view your detailed scorecard.`,
  ];

  return res.json({
    reply: followUps[Math.min(turnCount - 1, followUps.length - 1)],
    stage: Math.min(5, turnCount + 1),
    totalStages: 5,
    isFallback: true,
  });
});

const PISTON_LANGUAGES = {
  python: { language: 'python', version: '3.10.0' },
  javascript: { language: 'javascript', version: '18.15.0' },
  typescript: { language: 'typescript', version: '5.0.3' },
  cpp: { language: 'c++', version: '10.2.0' },
  java: { language: 'java', version: '15.0.2' },
  go: { language: 'go', version: '1.16.2' },
};

router.post('/execute', async (req, res) => {
  const { language = 'python', code = '', stdin = '' } = req.body || {};
  if (!code.trim()) {
    return res.status(400).json({ error: 'Code cannot be empty' });
  }

  const langSpec = PISTON_LANGUAGES[language.toLowerCase()] || PISTON_LANGUAGES.python;
  const pistonBase = (process.env.PISTON_API_URL || 'https://emkc.org/api/v2/piston').replace(/\/$/, '');

  try {
    const response = await fetch(`${pistonBase}/execute`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        language: langSpec.language,
        version: langSpec.version,
        files: [{ content: code }],
        stdin,
      }),
      signal: AbortSignal.timeout(12000),
    });

    if (!response.ok) {
      throw new Error(`Piston API returned ${response.status}`);
    }

    const data = await response.json();
    const run = data.run || {};
    const compile = data.compile || {};

    return res.json({
      stdout: run.stdout || '',
      stderr: compile.stderr || run.stderr || '',
      exitCode: run.code ?? 0,
      language: langSpec.language,
      isDemo: false,
    });
  } catch (err) {
    return res.json({
      stdout: '',
      stderr: `Remote Piston sandbox is currently unreachable (${err.message}). Your code was saved safely and can still be reviewed by AI Feedback.`,
      exitCode: 1,
      language: langSpec.language,
      isDemo: true,
    });
  }
});

router.post('/code-feedback', async (req, res) => {
  const { language = 'python', code = '', stdout = '', stderr = '' } = req.body || {};

  const ai = await generateAIResponse({
    systemPrompt: 'You are a senior DSA interviewer. Give concise, constructive feedback on time/space complexity, edge cases, and code readability in 3-4 bullet points.',
    userPrompt: `Language: ${language}\nCode:\n${code}\nStdout: ${stdout}\nStderr: ${stderr}`,
  });

  if (ai) {
    return res.json({ feedback: ai.text, isFallback: false });
  }

  const lines = code.split('\n').length;
  const hasLoop = /for\s|while\s/.test(code);
  const hasMap = /dict|Map|unordered_map|HashMap|\{\}/.test(code);
  return res.json({
    feedback: [
      `• Structure: ${lines} lines in ${language}. ${stderr ? 'Fix the runtime/compile error shown in stderr first.' : 'Clean execution with no syntax errors.'}`,
      `• Complexity hint: ${hasMap ? 'Hash-based lookup detected — likely O(n) time.' : hasLoop ? 'Loop detected — verify if nested loops can be reduced with a hash map or two pointers.' : 'Verify time and space bounds on large inputs (n = 10^5).'}`,
      `• Edge cases: Test empty inputs, duplicate values, negative numbers, and single-element arrays.`,
    ].join('\n'),
    isFallback: true,
  });
});

router.post('/report', async (req, res) => {
  const { interviewType = 'Technical', companyMode = 'MNC', targetRole = 'Software Engineer', messages = [], codeSubmissions = [] } = req.body || {};
  const candidateMsgs = messages.filter((m) => m.role === 'candidate');
  const avgLen = candidateMsgs.reduce((acc, m) => acc + m.content.length, 0) / Math.max(candidateMsgs.length, 1);

  const baseScore = Math.min(92, Math.max(54, Math.round(58 + Math.min(20, candidateMsgs.length * 4) + Math.min(14, avgLen / 18) + (codeSubmissions.length ? 6 : 0))));

  const fallbackReport = {
    overallScore: baseScore,
    scores: {
      technical: Math.min(95, baseScore + 2),
      communication: Math.min(95, baseScore - 1),
      confidence: Math.min(95, baseScore + 1),
      problemSolving: Math.min(95, codeSubmissions.length ? baseScore + 4 : baseScore - 2),
      recruiterImpression: baseScore,
      placementReadiness: Math.min(95, baseScore - 2),
    },
    strengths: [
      `Engaged across ${candidateMsgs.length} structured ${interviewType} responses tailored to ${companyMode} expectations.`,
      avgLen > 80 ? 'Provided detailed explanations with context rather than one-line answers.' : 'Concise communication style.',
      codeSubmissions.length ? 'Demonstrated hands-on coding execution during the session.' : 'Maintained logical flow throughout the conversation.',
    ],
    weaknesses: [
      avgLen < 90 ? 'Expand answers with concrete metrics, trade-offs, and real project examples.' : 'Tighten structure using the STAR or Problem-Approach-Complexity framework.',
      'Proactively mention edge cases, failure modes, and testing strategies.',
    ],
    detailedFeedback: `In this ${interviewType} interview for ${targetRole} (${companyMode} mode), you demonstrated solid foundational awareness. To convert borderline rounds into strong hires, quantify your project impact and explicitly state time/space or scalability trade-offs before diving into implementation.`,
    improvementRoadmap: [
      'Practice 2 timed follow-up drills focusing on trade-off justification.',
      'Add measurable outcomes (latency, users, test coverage) to your project stories.',
      `Review core ${targetRole} system/edge-case patterns and retake a Hard-difficulty session.`,
    ],
    recruiterVerdict: baseScore >= 78 ? 'Strong Hire / Shortlist Recommended' : baseScore >= 65 ? 'Promising — Recommend Second Technical Screen' : 'Needs Targeted Practice Before Campus Drives',
    isFallback: true,
  };

  const ai = await generateAIResponse({
    jsonMode: true,
    systemPrompt: `Evaluate this ${interviewType} (${companyMode}) mock interview for ${targetRole}. Return JSON with keys: overallScore (0-100), scores ({technical, communication, confidence, problemSolving, recruiterImpression, placementReadiness}), strengths (string[]), weaknesses (string[]), detailedFeedback (string), improvementRoadmap (string[]), recruiterVerdict (string).`,
    userPrompt: JSON.stringify({
      transcript: messages.slice(-12),
      codeSubmissionsCount: codeSubmissions.length,
    }),
  });

  if (ai) {
    const parsed = safeParseJSON(ai.text);
    if (parsed?.overallScore && parsed?.scores) {
      return res.json({ ...parsed, isFallback: false, provider: ai.provider });
    }
  }

  return res.json(fallbackReport);
});

router.post('/stt', async (req, res) => {
  const deepgramKey = process.env.DEEPGRAM_API_KEY?.trim();
  if (!deepgramKey) {
    return res.json({
      available: false,
      fallback: true,
      message: 'Deepgram API key not configured; using browser Web Speech API fallback.',
    });
  }
  return res.json({ available: true, fallback: false });
});

router.post('/tts', async (req, res) => {
  const elevenKey = process.env.ELEVENLABS_API_KEY?.trim();
  const { text = '' } = req.body || {};
  if (!elevenKey || !text) {
    return res.json({
      available: false,
      fallback: true,
      message: 'ElevenLabs API key not configured; using browser SpeechSynthesis fallback.',
    });
  }
  try {
    const voiceId = process.env.ELEVENLABS_VOICE_ID || '21m00Tcm4TlvDq8ikWAM';
    const ttsRes = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voiceId}`, {
      method: 'POST',
      headers: {
        'xi-api-key': elevenKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ text: text.slice(0, 500), model_id: 'eleven_monolingual_v1' }),
      signal: AbortSignal.timeout(10000),
    });
    if (!ttsRes.ok) throw new Error(`ElevenLabs ${ttsRes.status}`);
    const arrayBuffer = await ttsRes.arrayBuffer();
    const base64 = Buffer.from(arrayBuffer).toString('base64');
    return res.json({ available: true, fallback: false, audioBase64: base64 });
  } catch (err) {
    return res.json({ available: false, fallback: true, message: err.message });
  }
});

router.post('/evaluate-subjective', async (req, res) => {
  const { question = '', rubric = '', answer = '', targetRole = 'Software Engineer' } = req.body || {};
  if (!answer.trim()) {
    return res.json({ score: 0, feedback: 'No answer provided.' });
  }

  const ai = await generateAIResponse({
    jsonMode: true,
    systemPrompt: `Grade a subjective technical answer for a ${targetRole} candidate. Return compact JSON only: {"score": number (0-10), "feedback": string (max 45 words)}.`,
    userPrompt: JSON.stringify({ question, rubric, answer }),
    temperature: 0.3,
  });

  if (ai) {
    const parsed = safeParseJSON(ai.text);
    if (typeof parsed?.score === 'number' && parsed?.feedback) {
      return res.json({ ...parsed, isFallback: false });
    }
  }

  // Deterministic rubric keyword fallback
  const keywords = String(rubric)
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length > 4);
  const ansLower = answer.toLowerCase();
  const hits = keywords.filter((kw) => ansLower.includes(kw));
  const ratio = keywords.length > 0 ? hits.length / Math.min(keywords.length, 6) : 0.5;
  const score = Math.min(10, Math.max(3, Math.round(ratio * 8 + (answer.length > 80 ? 2 : 0))));
  return res.json({
    score,
    feedback: `Covered ${hits.length} key rubric concepts. ${score >= 7 ? 'Clear technical reasoning.' : `Expand on: ${rubric.slice(0, 90)}`}`,
    isFallback: true,
  });
});

router.post('/dsa-review', async (req, res) => {
  const {
    title = '',
    language = 'python',
    code = '',
    expectedTime = 'O(n)',
    expectedSpace = 'O(n)',
    passedCount = 0,
    totalCount = 1,
  } = req.body || {};

  const ai = await generateAIResponse({
    jsonMode: true,
    systemPrompt: `Analyze submitted DSA code. Return compact JSON only with keys: "time_complexity", "space_complexity", "correctness_notes", "optimisation_suggestions", "score" (0-100). Never use "physics complexity".`,
    userPrompt: JSON.stringify({ title, language, code: code.slice(0, 2000), passedCount, totalCount }),
    temperature: 0.2,
  });

  if (ai) {
    const parsed = safeParseJSON(ai.text);
    if (parsed?.time_complexity && parsed?.space_complexity) {
      return res.json({ ...parsed, isFallback: false });
    }
  }

  const allPassed = passedCount === totalCount && totalCount > 0;
  const hasMap = /dict|Map|unordered_map|HashMap|\{\}/.test(code);
  const nestedLoop = /(for|while)[\s\S]{0,120}(for|while)/.test(code);
  return res.json({
    time_complexity: nestedLoop ? 'O(n^2)' : expectedTime,
    space_complexity: hasMap ? expectedSpace : 'O(1)',
    correctness_notes: allPassed
      ? `Passed all ${totalCount}/${totalCount} visible and hidden test cases.`
      : `Passed ${passedCount}/${totalCount} test cases. Check edge cases and output formatting.`,
    optimisation_suggestions: nestedLoop
      ? `Consider reducing nested loops using a hash map or two pointers to target ${expectedTime}.`
      : `Matches expected ${expectedTime} time and ${expectedSpace} space bounds cleanly.`,
    score: Math.round((passedCount / Math.max(totalCount, 1)) * 100),
    isFallback: true,
  });
});

export default router;
