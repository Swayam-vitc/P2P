import { Router } from 'express';
import { generateAIResponse, safeParseJSON } from '../services/ai.js';

const router = Router();

const ROLE_TAXONOMY = {
  'Full Stack Developer': {
    summary: 'Designs, builds, and deploys end-to-end web applications across responsive UIs, REST/GraphQL APIs, and relational/NoSQL databases.',
    coreSkills: ['React', 'TypeScript', 'JavaScript', 'Node.js', 'Express', 'PostgreSQL', 'REST APIs', 'HTML/CSS', 'Tailwind CSS', 'Git', 'Docker', 'Testing'],
    toolsSkills: ['Git', 'Docker', 'CI/CD', 'Testing'],
    radarCategories: ['Frontend', 'Backend APIs', 'Databases', 'DSA & Logic', 'Tools & Cloud', 'Testing'],
    projects: [
      { title: 'Real-Time Collaborative Workspace', difficulty: 'Intermediate', skills: ['React', 'TypeScript', 'PostgreSQL'], impact: 'Demonstrates full-stack state sync, auth, and scalable DB schema design.' },
      { title: 'Multi-Tenant SaaS Analytics Portal', difficulty: 'Advanced', skills: ['Node.js', 'Docker', 'CI/CD'], impact: 'Shows production readiness, caching, and automated deployment pipelines.' },
    ],
  },
  'Frontend Developer': {
    summary: 'Crafts accessible, high-performance user interfaces with modern component architectures, state management, and design systems.',
    coreSkills: ['React', 'TypeScript', 'JavaScript', 'HTML5', 'CSS3', 'Tailwind CSS', 'Next.js', 'State Management', 'Web Performance', 'Accessibility', 'Testing', 'Git'],
    toolsSkills: ['Git', 'Testing', 'Web Performance', 'Accessibility'],
    radarCategories: ['UI Architecture', 'TypeScript', 'Performance', 'Accessibility', 'Testing', 'Design Systems'],
    projects: [
      { title: 'Accessible Design System & Component Library', difficulty: 'Intermediate', skills: ['React', 'TypeScript', 'Tailwind CSS'], impact: 'Proves deep mastery of reusable UI primitives and keyboard navigation.' },
      { title: 'Interactive Data Visualization Studio', difficulty: 'Intermediate', skills: ['Next.js', 'Testing'], impact: 'Highlights rendering optimization and clean state handling.' },
    ],
  },
  'Backend Developer': {
    summary: 'Architects resilient APIs, distributed services, database schemas, caching layers, and secure authentication pipelines.',
    coreSkills: ['Node.js', 'Python', 'PostgreSQL', 'Redis', 'REST APIs', 'GraphQL', 'Docker', 'Authentication', 'System Design', 'SQL', 'Git', 'CI/CD'],
    toolsSkills: ['Docker', 'Git', 'CI/CD'],
    radarCategories: ['API Design', 'Databases', 'Caching & Queues', 'Security', 'System Design', 'DSA'],
    projects: [
      { title: 'Distributed Rate-Limited API Gateway', difficulty: 'Advanced', skills: ['Node.js', 'Redis', 'Docker'], impact: 'Showcases concurrency control, token-bucket algorithms, and observability.' },
      { title: 'Event-Driven Order Processing Service', difficulty: 'Intermediate', skills: ['PostgreSQL', 'REST APIs'], impact: 'Demonstrates transactional integrity and idempotent API design.' },
    ],
  },
  'Software Engineer': {
    summary: 'Applies CS fundamentals, data structures, clean object-oriented design, and full-lifecycle testing to build reliable software.',
    coreSkills: ['Python', 'Java', 'C++', 'Data Structures', 'Algorithms', 'OOP', 'SQL', 'Git', 'REST APIs', 'Testing', 'Linux', 'System Design'],
    toolsSkills: ['Git', 'Testing', 'Linux'],
    radarCategories: ['DSA', 'Core Language', 'OOP & Design', 'Databases', 'OS & Networking', 'Testing'],
    projects: [
      { title: 'Concurrent Task Scheduler & CLI', difficulty: 'Intermediate', skills: ['Python', 'Data Structures', 'Testing'], impact: 'Demonstrates strong CS fundamentals, concurrency, and test coverage.' },
    ],
  },
  'Data Analyst': {
    summary: 'Transforms raw operational data into actionable business insights using SQL, Python, statistical modeling, and executive dashboards.',
    coreSkills: ['SQL', 'Python', 'Pandas', 'Excel', 'Tableau', 'Power BI', 'Statistics', 'Data Cleaning', 'A/B Testing', 'Data Visualization', 'ETL', 'Git'],
    toolsSkills: ['Excel', 'Tableau', 'Power BI', 'Git'],
    radarCategories: ['SQL & Querying', 'Python & Pandas', 'BI Dashboards', 'Statistics', 'Data Cleaning', 'Storytelling'],
    projects: [
      { title: 'E-Commerce Funnel & Churn Cohort Analysis', difficulty: 'Intermediate', skills: ['SQL', 'Python', 'Pandas', 'Tableau'], impact: 'Demonstrates retention modeling and executive KPI storytelling.' },
    ],
  },
  'Data Scientist': {
    summary: 'Builds predictive machine learning models, designs experiments, and deploys statistical pipelines to solve complex business problems.',
    coreSkills: ['Python', 'Machine Learning', 'Scikit-Learn', 'PyTorch', 'SQL', 'Statistics', 'Feature Engineering', 'NLP', 'Deep Learning', 'Pandas', 'MLOps', 'Git'],
    toolsSkills: ['Git', 'MLOps', 'Pandas'],
    radarCategories: ['ML Algorithms', 'Statistics & Math', 'Feature Eng.', 'Deep Learning', 'SQL & Data', 'MLOps'],
    projects: [
      { title: 'End-to-End Placement & Attrition Predictor', difficulty: 'Intermediate', skills: ['Python', 'Scikit-Learn', 'MLOps'], impact: 'Covers model explainability, cross-validation, and FastAPI serving.' },
    ],
  },
  'DevOps Engineer': {
    summary: 'Automates infrastructure, CI/CD pipelines, container orchestration, observability, and cloud security for reliable software delivery.',
    coreSkills: ['Linux', 'Docker', 'Kubernetes', 'Terraform', 'AWS', 'CI/CD', 'GitHub Actions', 'Bash', 'Python', 'Prometheus', 'Networking', 'Git'],
    toolsSkills: ['Docker', 'Kubernetes', 'Terraform', 'CI/CD', 'Git'],
    radarCategories: ['Containers & K8s', 'Cloud & IaC', 'CI/CD', 'Observability', 'Linux & Net', 'Security'],
    projects: [
      { title: 'Zero-Downtime Kubernetes GitOps Pipeline', difficulty: 'Advanced', skills: ['Kubernetes', 'Docker', 'Terraform', 'CI/CD'], impact: 'Proves production infrastructure-as-code and automated rollbacks.' },
    ],
  },
  'Cloud Engineer': {
    summary: 'Designs, provisions, and secures scalable cloud infrastructure across AWS/GCP/Azure with Infrastructure as Code.',
    coreSkills: ['AWS', 'Linux', 'Terraform', 'Docker', 'Networking', 'IAM', 'Python', 'CI/CD', 'Kubernetes', 'Monitoring', 'SQL', 'Git'],
    toolsSkills: ['Terraform', 'Docker', 'CI/CD', 'Git'],
    radarCategories: ['Cloud Core', 'IaC', 'Networking', 'Security/IAM', 'Automation', 'Containers'],
    projects: [
      { title: 'Multi-Region Serverless API Infrastructure', difficulty: 'Intermediate', skills: ['AWS', 'Terraform', 'CI/CD'], impact: 'Demonstrates repeatable cloud provisioning and least-privilege IAM.' },
    ],
  },
  'UI/UX Designer': {
    summary: 'Designs intuitive user journeys, wireframes, interactive prototypes, and accessible design systems backed by user research.',
    coreSkills: ['Figma', 'User Research', 'Wireframing', 'Prototyping', 'Design Systems', 'Accessibility', 'Information Architecture', 'Usability Testing', 'Visual Hierarchy', 'HTML/CSS', 'Interaction Design', 'Typography'],
    toolsSkills: ['Figma', 'Prototyping', 'Design Systems'],
    radarCategories: ['Visual Design', 'UX Research', 'Prototyping', 'Design Systems', 'Accessibility', 'Interaction'],
    projects: [
      { title: 'End-to-End EdTech Mobile App Case Study', difficulty: 'Intermediate', skills: ['Figma', 'User Research', 'Prototyping'], impact: 'Demonstrates problem framing, user flows, and measurable usability gains.' },
    ],
  },
  'Cybersecurity Analyst': {
    summary: 'Protects systems and networks through threat monitoring, vulnerability assessment, incident response, and secure architecture reviews.',
    coreSkills: ['Network Security', 'Linux', 'SIEM', 'OWASP Top 10', 'Penetration Testing', 'Python', 'Cryptography', 'IAM', 'Incident Response', 'Cloud Security', 'Wireshark', 'Risk Assessment'],
    toolsSkills: ['Linux', 'SIEM', 'Wireshark'],
    radarCategories: ['Network Sec', 'AppSec / OWASP', 'SIEM & SOC', 'Linux & Scripting', 'Cloud & IAM', 'Incident Resp.'],
    projects: [
      { title: 'Automated Web Vulnerability Scanner & Report', difficulty: 'Intermediate', skills: ['Python', 'OWASP Top 10', 'Network Security'], impact: 'Shows practical understanding of XSS, SQLi, and remediation.' },
    ],
  },
  'Mobile Developer': {
    summary: 'Builds responsive, offline-capable iOS and Android applications using React Native, Flutter, or native toolchains.',
    coreSkills: ['React Native', 'Flutter', 'TypeScript', 'Dart', 'REST APIs', 'Mobile UI', 'State Management', 'SQLite', 'Firebase', 'Git', 'Testing', 'App Deployment'],
    toolsSkills: ['Git', 'Firebase', 'Testing'],
    radarCategories: ['Mobile UI', 'State & Sync', 'APIs & Storage', 'Performance', 'Testing', 'Deployment'],
    projects: [
      { title: 'Offline-First Campus Placement Companion App', difficulty: 'Intermediate', skills: ['React Native', 'TypeScript', 'Firebase'], impact: 'Showcases smooth navigation, local persistence, and push alerts.' },
    ],
  },
};

function normalizeSkill(s) {
  const raw = String(s || '').trim().toLowerCase();
  if (raw === 'html' || raw === 'html5' || raw === 'css' || raw === 'css3' || raw === 'html/css') return 'html/css';
  if (raw === 'react.js' || raw === 'reactjs') return 'react';
  if (raw === 'node' || raw === 'nodejs' || raw === 'node.js') return 'node.js';
  if (raw === 'postgres' || raw === 'postgresql') return 'postgresql';
  if (raw === 'js') return 'javascript';
  if (raw === 'ts') return 'typescript';
  return raw;
}

function buildDeterministicSkillGap({
  targetRole,
  currentSkills = [],
  resumeSkills = [],
  leetcodeLanguages = [],
  hasResume = false,
  hasProjects = false,
  profileCompleteness = 0,
  leetcodeSolved = 0,
  jobDescription = '',
}) {
  const roleKey =
    Object.keys(ROLE_TAXONOMY).find((k) => k.toLowerCase() === String(targetRole || '').toLowerCase()) ||
    'Full Stack Developer';
  const roleDef = ROLE_TAXONOMY[roleKey];

  // Combine strictly verified sources only
  const verifiedSet = new Set([
    ...currentSkills.map(normalizeSkill),
    ...resumeSkills.map(normalizeSkill),
    ...leetcodeLanguages.map(normalizeSkill),
  ].filter(Boolean));

  // Genuine zero state if no verified evidence exists
  if (verifiedSet.size === 0 && !hasResume && leetcodeSolved === 0) {
    return {
      targetRole: roleKey,
      roleSummary: roleDef.summary,
      readinessScore: 0,
      roleMatchPct: 0,
      readinessLevel: 'Beginner',
      currentSkills: [],
      missingSkills: [],
      gaps: [],
      radarData: [],
      projectRecommendations: roleDef.projects,
      marketTrends: [],
      recruiterSummary: 'No verified skills, resume, or coding data detected yet.',
      scoreBreakdown: { coreSkills: 0, projects: 0, codingDsa: 0, tools: 0, completeness: 0 },
      sourcesUsed: [],
      advancedInsights: {
        careerTwin: { currentTrajectory: roleKey, alternatePath: 'Upload resume to unlock', projectedSalaryBand: 'Pending data' },
        employabilityHeatmap: [],
        burnoutSignal: { status: 'Not started', recommendedWeeklyHours: 10, tip: 'Upload a resume or add skills in Profile first.' },
        aiMentorTip: 'No skills detected. Upload a resume or complete your profile to get started.',
      },
      isEmptyState: true,
      isFallback: true,
    };
  }

  const targetSkills = [...roleDef.coreSkills];
  if (jobDescription) {
    const jdLower = jobDescription.toLowerCase();
    const extraTech = ['React', 'TypeScript', 'JavaScript', 'Node.js', 'Python', 'SQL', 'PostgreSQL', 'Docker', 'Kubernetes', 'AWS', 'Git', 'Redis', 'GraphQL', 'Next.js', 'Tailwind CSS', 'FastAPI', 'CI/CD'];
    extraTech.forEach((tech) => {
      if (jdLower.includes(tech.toLowerCase()) && !targetSkills.some((t) => normalizeSkill(t) === normalizeSkill(tech))) {
        targetSkills.push(tech);
      }
    });
  }

  const haveSkills = targetSkills.filter((s) => verifiedSet.has(normalizeSkill(s)));
  const missingSkills = targetSkills.filter((s) => !verifiedSet.has(normalizeSkill(s)));

  // Weighted deterministic components:
  // Core technical 45%, Projects 20%, Coding/DSA 15%, Tools/deployment 10%, Resume/profile completeness 10%
  const coreCoverage = haveSkills.length / Math.max(targetSkills.length, 1);
  const coreScore = Math.round(coreCoverage * 45);

  const projectScore = hasProjects ? 20 : hasResume ? 12 : 4;
  const codingScore = leetcodeSolved > 0 ? Math.min(15, Math.round((leetcodeSolved / 100) * 15)) : 0;

  const toolsHave = roleDef.toolsSkills.filter((t) => verifiedSet.has(normalizeSkill(t)));
  const toolsScore = Math.round((toolsHave.length / Math.max(roleDef.toolsSkills.length, 1)) * 10);

  const completenessScore = Math.round((Math.min(100, Math.max(0, profileCompleteness)) / 100) * 10);

  const readinessScore = Math.min(100, coreScore + projectScore + codingScore + toolsScore + completenessScore);
  const roleMatchPct = Math.round(coreCoverage * 100);

  const readinessLevel =
    readinessScore >= 80 ? 'Strong' : readinessScore >= 65 ? 'Job-ready' : readinessScore >= 45 ? 'Learning' : readinessScore >= 25 ? 'Building' : 'Beginner';

  const gaps = missingSkills.map((skill, idx) => {
    const severity = idx < 3 ? 'critical' : idx < 6 ? 'high' : 'medium';
    return {
      skill,
      severity,
      priority: idx + 1,
      currentLevel: 0,
      targetLevel: 80,
      estimatedHours: severity === 'critical' ? 16 : severity === 'high' ? 12 : 8,
      recommendation: `Build a focused mini-module using ${skill}, document trade-offs in your README, and solve scenario questions around ${skill}.`,
    };
  });

  const radarData = roleDef.radarCategories.map((cat, idx) => {
    const base = Math.min(95, Math.max(10, roleMatchPct + ((idx * 5) % 15) - 5));
    return { subject: cat, current: base, target: 85 };
  });

  const sourcesUsed = [
    hasResume ? 'Parsed Resume' : null,
    currentSkills.length > 0 ? 'Profile Skills' : null,
    leetcodeSolved > 0 ? 'LeetCode Languages/DSA' : null,
  ].filter(Boolean);

  return {
    targetRole: roleKey,
    roleSummary: roleDef.summary,
    readinessScore,
    roleMatchPct,
    readinessLevel,
    currentSkills: haveSkills,
    missingSkills,
    gaps,
    radarData,
    projectRecommendations: roleDef.projects,
    marketTrends: [
      { trend: `${roleKey} Hiring Demand`, delta: '+18% YoY', note: 'Strong demand for candidates with verified project metrics and clean Git history.' },
      { trend: 'Production Readiness', delta: 'Top Filter', note: 'Deployed demos with automated tests outperform coursework-only resumes.' },
    ],
    recruiterSummary: `Verified ${haveSkills.length}/${targetSkills.length} ${roleKey} competencies (${roleMatchPct}% match) from ${sourcesUsed.join(', ') || 'profile'}. Closing ${missingSkills.slice(0, 3).join(', ') || 'system depth'} will raise readiness from ${readinessScore}/100.`,
    scoreBreakdown: {
      coreSkills: coreScore,
      projects: projectScore,
      codingDsa: codingScore,
      tools: toolsScore,
      completeness: completenessScore,
    },
    sourcesUsed,
    advancedInsights: {
      careerTwin: {
        currentTrajectory: `${roleKey} (${readinessLevel})`,
        alternatePath: roleKey.includes('Full Stack') ? 'Backend Developer' : 'Software Engineer',
        projectedSalaryBand: 'Entry-to-Mid Tier',
      },
      employabilityHeatmap: [
        { area: 'Core Stack (45%)', score: Math.round((coreScore / 45) * 100) },
        { area: 'Projects (20%)', score: Math.round((projectScore / 20) * 100) },
        { area: 'Coding/DSA (15%)', score: Math.round((codingScore / 15) * 100) },
        { area: 'Tools & Profile (20%)', score: Math.round(((toolsScore + completenessScore) / 20) * 100) },
      ],
      burnoutSignal: {
        status: missingSkills.length > 7 ? 'Moderate Load — Pace Weekly' : 'Sustainable Pace',
        recommendedWeeklyHours: 12,
        tip: 'Focus on 1 critical missing skill per week with a small deployed deliverable.',
      },
      aiMentorTip: missingSkills[0]
        ? `Prioritize ${missingSkills[0]} next: building one small project feature with it boosts both skill coverage and portfolio proof.`
        : 'Your verified stack is well-aligned! Shift focus to timed mock interviews.',
    },
    isEmptyState: false,
    isFallback: true,
  };
}

router.post('/skill-gap', async (req, res) => {
  const body = req.body || {};
  const baseline = buildDeterministicSkillGap({
    targetRole: body.targetRole || 'Full Stack Developer',
    currentSkills: body.currentSkills || [],
    resumeSkills: body.resumeSkills || [],
    leetcodeLanguages: body.leetcodeLanguages || [],
    hasResume: Boolean(body.hasResume),
    hasProjects: Boolean(body.hasProjects),
    profileCompleteness: Number(body.profileCompleteness || 0),
    leetcodeSolved: Number(body.leetcodeSolved || 0),
    jobDescription: body.jobDescription || '',
  });

  if (baseline.isEmptyState) {
    return res.json(baseline);
  }

  const ai = await generateAIResponse({
    jsonMode: true,
    systemPrompt: `You are RozgaarHub's Career Intelligence Engine. Given a candidate's verified skills and deterministic scores, return JSON with keys: "recruiterSummary" (2 crisp sentences) and "aiMentorTip" (1 actionable sentence). Do not invent skills not listed.`,
    userPrompt: JSON.stringify({
      targetRole: baseline.targetRole,
      readinessScore: baseline.readinessScore,
      roleMatchPct: baseline.roleMatchPct,
      currentSkills: baseline.currentSkills,
      missingSkills: baseline.missingSkills,
    }),
  });

  if (ai) {
    const parsed = safeParseJSON(ai.text);
    if (parsed?.recruiterSummary) baseline.recruiterSummary = parsed.recruiterSummary;
    if (parsed?.aiMentorTip) baseline.advancedInsights.aiMentorTip = parsed.aiMentorTip;
    baseline.isFallback = false;
  }

  return res.json(baseline);
});

router.post('/roadmap', async (req, res) => {
  const { targetRole = 'Full Stack Developer', missingSkills = [], currentSkills = [] } = req.body || {};
  const roleKey =
    Object.keys(ROLE_TAXONOMY).find((k) => k.toLowerCase() === String(targetRole).toLowerCase()) ||
    'Full Stack Developer';
  const roleDef = ROLE_TAXONOMY[roleKey];
  const focusSkills = missingSkills.length > 0 ? missingSkills : roleDef.coreSkills.slice(0, 6);

  const milestones = [
    {
      id: 'm1',
      timeline: '3 WEEKS',
      level: 'Foundational',
      title: `Build ${roleKey} Core Foundations`,
      area: 'Core Stack',
      estimatedHours: 24,
      skills: focusSkills.slice(0, 3),
      outcome: `Confidently build and test core ${roleKey} features using ${focusSkills.slice(0, 2).join(' and ')}.`,
      resources: [
        { title: `Official ${focusSkills[0] || roleKey} Documentation`, type: 'Docs' },
        { title: `${roleKey} Architecture & Best Practices`, type: 'Guide' },
      ],
      projects: [roleDef.projects[0]?.title || `${roleKey} Starter Module`],
      tasks: [
        {
          id: 't1',
          title: `Master ${focusSkills[0] || roleDef.coreSkills[0]} core patterns and error handling`,
          explanation: `Build clean, modular code using ${focusSkills[0] || roleDef.coreSkills[0]} with proper edge-case checks.`,
          hours: 8,
          resourceUrl: 'https://developer.mozilla.org/',
          deliverable: 'Working module with README',
        },
        {
          id: 't2',
          title: `Integrate ${focusSkills[1] || roleDef.coreSkills[1]} with data validation`,
          explanation: `Connect ${focusSkills[1] || roleDef.coreSkills[1]} into a real workflow and handle invalid inputs cleanly.`,
          hours: 10,
          deliverable: 'Validated feature PR',
        },
        {
          id: 't3',
          title: `Add ${focusSkills[2] || 'unit tests'} and responsive state handling`,
          explanation: 'Verify loading, empty, and error states with automated checks.',
          hours: 6,
          deliverable: 'Passing test suite',
        },
      ],
    },
    {
      id: 'm2',
      timeline: '3 WEEKS',
      level: 'Intermediate',
      title: `Applied ${roleKey} Systems & Portfolio Proof`,
      area: 'Applied Build',
      estimatedHours: 26,
      skills: focusSkills.slice(3, 6).length ? focusSkills.slice(3, 6) : roleDef.toolsSkills,
      outcome: `Ship an end-to-end ${roleKey} project with production tooling and measurable metrics.`,
      resources: [
        { title: 'Production Deployment & CI/CD Checklist', type: 'Guide' },
      ],
      projects: [roleDef.projects[0]?.title || `${roleKey} Capstone`],
      tasks: [
        {
          id: 't4',
          title: `Implement ${focusSkills[3] || roleDef.toolsSkills[0]} in your capstone project`,
          explanation: 'Apply production-grade configuration, security, and environment separation.',
          hours: 10,
          deliverable: 'Configured project repo',
        },
        {
          id: 't5',
          title: `Benchmark performance and document trade-offs`,
          explanation: 'Measure latency or accuracy before/after optimization and record metrics on your resume.',
          hours: 8,
          deliverable: 'Quantified resume bullets',
        },
        {
          id: 't6',
          title: 'Deploy live preview with automated build checks',
          explanation: 'Ensure recruiters can test a live working URL without local setup.',
          hours: 8,
          deliverable: 'Live deployed URL',
        },
      ],
    },
    {
      id: 'm3',
      timeline: '2 WEEKS',
      level: 'Advanced',
      title: `${roleKey} Interview & Problem-Solving Readiness`,
      area: 'Interview Prep',
      estimatedHours: 18,
      skills: ['DSA', 'System Design', ...focusSkills.slice(0, 2)],
      outcome: `Achieve 75%+ readiness across technical, behavioural, and coding rounds for ${roleKey}.`,
      resources: [
        { title: 'RozgaarHub Mock Interview Studio', type: 'Practice' },
      ],
      projects: ['Complete 2 full-length Mock Interviews & review AI scorecard'],
      tasks: [
        {
          id: 't7',
          title: 'Solve 15 targeted Medium DSA problems in weak topics',
          explanation: 'Focus on Binary Search, Hash Tables, Trees, and Graph traversal patterns.',
          hours: 8,
          deliverable: '15 accepted LeetCode solutions',
        },
        {
          id: 't8',
          title: `Complete 1 Technical + 1 HR Mock Interview for ${roleKey}`,
          explanation: 'Practice articulating architecture trade-offs and STAR behavioural stories.',
          hours: 5,
          deliverable: 'Saved interview scorecards',
        },
        {
          id: 't9',
          title: 'Re-scan Resume in Resume Analyzer against target JD',
          explanation: 'Verify 80+ ATS score after adding your new project and skills.',
          hours: 5,
          deliverable: 'Updated ATS-ready PDF',
        },
      ],
    },
  ];

  return res.json({
    targetRole: roleKey,
    estimatedDuration: '2–3 months',
    disclaimer: 'AI-generated learning roadmaps are structured guidance to accelerate preparation and do not guarantee job placement.',
    milestones,
    currentSkillsCount: currentSkills.length,
  });
});

router.post('/jd-match', async (req, res) => {
  const { jobDescription = '', candidates = [] } = req.body || {};
  const jdLower = String(jobDescription).toLowerCase();

  const knownKeywords = [
    'React', 'TypeScript', 'JavaScript', 'Node.js', 'Express', 'Python', 'FastAPI', 'SQL',
    'PostgreSQL', 'MongoDB', 'Redis', 'Docker', 'Kubernetes', 'AWS', 'Tailwind CSS',
    'Next.js', 'GraphQL', 'REST APIs', 'Git', 'CI/CD', 'Machine Learning', 'Java', 'C++',
    'System Design', 'Testing', 'Figma', 'Linux',
  ];

  const extractedSkills = knownKeywords.filter((kw) => jdLower.includes(kw.toLowerCase()));
  const mustHaveSkills = extractedSkills.length > 0 ? extractedSkills : ['React', 'TypeScript', 'Node.js', 'SQL', 'Git'];

  const ranked = candidates.map((c) => {
    const cSkills = (c.skills || []).map((s) => s.toLowerCase());
    const matched = mustHaveSkills.filter((reqSkill) => cSkills.some((cs) => cs.includes(reqSkill.toLowerCase()) || reqSkill.toLowerCase().includes(cs)));
    const missing = mustHaveSkills.filter((reqSkill) => !matched.includes(reqSkill));
    const skillRatio = matched.length / Math.max(mustHaveSkills.length, 1);
    const readinessBonus = ((c.readiness_score || 60) / 100) * 0.2;
    const matchScore = Math.min(98, Math.round(skillRatio * 80 + readinessBonus * 100));

    return {
      ...c,
      matchScore,
      matchedSkills: matched,
      missingSkills: missing,
      rationale: `Matches ${matched.length}/${mustHaveSkills.length} extracted JD skills (${matched.join(', ') || 'none'}). ${missing.length ? `Needs ramp-up on ${missing.slice(0, 3).join(', ')}.` : 'Strong full alignment.'}`,
      recommendedShortlist: matchScore >= 65,
    };
  }).sort((a, b) => b.matchScore - a.matchScore);

  return res.json({
    extractedSkills: mustHaveSkills,
    rankedCandidates: ranked,
    transparencyNote: 'Scores are calculated transparently from explicit skill overlap and profile readiness signals. Always review candidate portfolios and interview performance before final hiring decisions.',
  });
});

export default router;
