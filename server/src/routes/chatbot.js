import { Router } from 'express';
import { generateAIResponse } from '../services/ai.js';

const router = Router();

router.post('/', async (req, res) => {
  const { message = '', context = {} } = req.body || {};
  if (!message.trim()) {
    return res.status(400).json({ error: 'Message is required' });
  }

  const ai = await generateAIResponse({
    systemPrompt: `You are RozgaarHub AI Assistant, a concise, encouraging placement-readiness mentor. Help students with resume ATS optimization, skill gaps, DSA prep, mock interviews, and navigating RozgaarHub. Keep replies under 120 words.`,
    userPrompt: `User context: ${JSON.stringify(context)}\nQuestion: ${message}`,
  });

  if (ai) {
    return res.json({ reply: ai.text, isFallback: false, provider: ai.provider });
  }

  const q = message.toLowerCase();
  let reply =
    'I can help you boost your placement readiness on RozgaarHub! Try uploading your resume in **Resume Analyzer**, running a **Skill Gap Analysis** for your target role, or practicing a **Mock Interview** with live feedback.';

  if (q.includes('resume') || q.includes('ats')) {
    reply =
      'For a 85+ ATS score: use a single-column layout, mirror exact keywords from the job description, and quantify every project bullet (e.g., "Reduced API latency by 35%"). Check **Resume Analyzer** to scan yours!';
  } else if (q.includes('leetcode') || q.includes('dsa') || q.includes('coding')) {
    reply =
      'Focus on high-ROI DSA patterns: Arrays/Hashing, Two Pointers, Sliding Window, Trees, Graphs, and Dynamic Programming. Link your username in **Coding Profiles** to track topic strengths.';
  } else if (q.includes('interview')) {
    reply =
      'Head to **Mock Interviews** to practice Technical, HR, System Design, or DSA rounds with our live Monaco code editor and instant scorecard.';
  } else if (q.includes('roadmap') || q.includes('skill')) {
    reply =
      'Open **Skill Gap Analysis**, pick your target role, and click **Generate Roadmap** to get a week-by-week plan with trackable tasks.';
  }

  return res.json({ reply, isFallback: true });
});

export default router;
