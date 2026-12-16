import io
import os
import re
from typing import Any, Dict, List, Optional

from dotenv import load_dotenv
from fastapi import FastAPI, File, Form, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

load_dotenv()

app = FastAPI(title="RozgaarHub ML & Resume Service", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

TECH_SKILLS = [
    "Python", "JavaScript", "TypeScript", "React", "Next.js", "Node.js", "Express",
    "FastAPI", "Django", "Flask", "Java", "C++", "C", "Go", "Rust", "SQL",
    "PostgreSQL", "MySQL", "MongoDB", "Redis", "Docker", "Kubernetes", "AWS",
    "GCP", "Azure", "Git", "CI/CD", "Tailwind CSS", "HTML", "CSS", "GraphQL",
    "REST APIs", "Machine Learning", "Deep Learning", "PyTorch", "TensorFlow",
    "Scikit-Learn", "Pandas", "NumPy", "Figma", "Linux", "System Design",
]

SOFT_SKILLS = [
    "Communication", "Leadership", "Teamwork", "Problem Solving", "Agile",
    "Time Management", "Collaboration", "Mentoring", "Presentation",
]

ROLE_KEYWORDS = {
    "Full Stack Developer": ["React", "TypeScript", "Node.js", "PostgreSQL", "REST APIs", "Docker", "Git", "Testing"],
    "Frontend Developer": ["React", "TypeScript", "JavaScript", "Tailwind CSS", "HTML", "CSS", "Next.js", "Git"],
    "Backend Developer": ["Node.js", "Python", "PostgreSQL", "Redis", "Docker", "REST APIs", "System Design", "CI/CD"],
    "Data Scientist": ["Python", "Machine Learning", "Scikit-Learn", "PyTorch", "Pandas", "SQL", "Statistics"],
    "Data Analyst": ["SQL", "Python", "Pandas", "Excel", "Tableau", "Power BI", "Statistics"],
    "DevOps Engineer": ["Docker", "Kubernetes", "AWS", "CI/CD", "Linux", "Terraform", "Git"],
}


def extract_text_from_bytes(filename: str, content: bytes) -> str:
    lower = filename.lower()
    if lower.endswith(".pdf"):
        try:
            from pypdf import PdfReader
            reader = PdfReader(io.BytesIO(content))
            return "\n".join(page.extract_text() or "" for page in reader.pages)
        except Exception:
            pass
    elif lower.endswith(".docx"):
        try:
            from docx import Document
            doc = Document(io.BytesIO(content))
            parts = [p.text for p in doc.paragraphs if p.text.strip()]
            for table in doc.tables:
                for row in table.rows:
                    parts.append(" ".join(cell.text.strip() for cell in row.cells if cell.text.strip()))
            return "\n".join(parts)
        except Exception:
            pass
    return content.decode("utf-8", errors="ignore")


def analyze_resume_text(text: str, target_role: str = "Full Stack Developer", job_description: str = "") -> Dict[str, Any]:
    clean = re.sub(r"\s+", " ", text).strip()
    lower = text.lower()

    email_match = re.search(r"[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}", text)
    phone_match = re.search(r"(?:\+?\d{1,3}[\s-]?)?\(?\d{3,5}\)?[\s.-]?\d{3,5}[\s.-]?\d{3,5}", text)
    linkedin_match = re.search(r"(?:https?://)?(?:www\.)?linkedin\.com/in/[a-zA-Z0-9_-]+", text, re.I)
    github_match = re.search(r"(?:https?://)?(?:www\.)?github\.com/[a-zA-Z0-9_-]+", text, re.I)

    lines = [ln.strip() for ln in text.splitlines() if ln.strip()]
    candidate_name = lines[0][:60] if lines else "Candidate"

    found_tech = []
    for s in TECH_SKILLS:
        s_low = s.lower()
        if s_low in ["c", "r"]:
            if re.search(rf"(?<![a-zA-Z0-9_+#]){re.escape(s_low)}(?![a-zA-Z0-9_+#])", lower):
                found_tech.append(s)
        elif s_low in ["c++", "c#"]:
            if s_low in lower:
                found_tech.append(s)
        elif re.search(rf"\b{re.escape(s_low)}\b", lower):
            found_tech.append(s)
    found_tech = list(dict.fromkeys(found_tech))
    found_soft = [s for s in SOFT_SKILLS if s.lower() in lower]

    has_education = any(k in lower for k in ["b.tech", "b.e.", "bachelor", "master", "university", "college", "cgpa", "gpa", "education"])
    has_experience = any(k in lower for k in ["experience", "intern", "engineer", "developer", "worked", "built", "led"])
    has_projects = "project" in lower
    has_certs = any(k in lower for k in ["certification", "certified", "certificate", "aws certified", "coursera"])
    metrics_count = len(re.findall(r"\b\d+(?:\.\d+)?%|\b\d+x\b|\b\d+\+\b", text))

    expected = ROLE_KEYWORDS.get(target_role, ROLE_KEYWORDS["Full Stack Developer"])
    if job_description:
        jd_lower = job_description.lower()
        jd_skills = [s for s in TECH_SKILLS if s.lower() in jd_lower]
        if jd_skills:
            expected = list(dict.fromkeys(jd_skills + expected))[:10]

    missing_keywords = [k for k in expected if k not in found_tech]
    matched_count = len(expected) - len(missing_keywords)

    contact_score = 40 + (20 if email_match else 0) + (15 if phone_match else 0) + (15 if github_match else 0) + (10 if linkedin_match else 0)
    skills_score = min(98, 35 + len(found_tech) * 5)
    impact_score = min(96, 40 + metrics_count * 12 + (15 if has_projects else 0))
    role_alignment_score = min(98, int((matched_count / max(len(expected), 1)) * 100))

    ats_score = min(
        96,
        max(
            32,
            int(contact_score * 0.15 + skills_score * 0.30 + impact_score * 0.25 + role_alignment_score * 0.30),
        ),
    )

    recommendations: List[Dict[str, str]] = []
    if metrics_count < 2:
        recommendations.append({
            "category": "Quantified Impact",
            "priority": "high",
            "suggestion": "Add measurable numbers to project and internship bullets (e.g., 'Improved query latency by 38%' or 'Served 500+ active users').",
        })
    if missing_keywords:
        recommendations.append({
            "category": "Role Keywords",
            "priority": "high",
            "suggestion": f"Incorporate missing {target_role} keywords where you have hands-on experience: {', '.join(missing_keywords[:5])}.",
        })
    if not github_match:
        recommendations.append({
            "category": "Profile Links",
            "priority": "medium",
            "suggestion": "Include a clickable GitHub or live portfolio URL in the header so recruiters can verify your code.",
        })
    if not has_certs:
        recommendations.append({
            "category": "Certifications",
            "priority": "low",
            "suggestion": "List relevant verified certifications or hackathon honors to strengthen shortlisting signals.",
        })
    if not recommendations:
        recommendations.append({
            "category": "Polish",
            "priority": "low",
            "suggestion": "Strong ATS structure! Tailor your top 3 bullets to mirror the exact verbs in your target job description.",
        })

    return {
        "atsScore": ats_score,
        "scoreExplanation": f"Scored {ats_score}/100 based on contact completeness ({contact_score}%), technical skill density ({len(found_tech)} skills), quantified achievements ({metrics_count} metrics), and {target_role} keyword alignment ({role_alignment_score}%).",
        "parsedData": {
            "contact": {
                "name": candidate_name,
                "email": email_match.group(0) if email_match else "",
                "phone": phone_match.group(0) if phone_match else "",
                "linkedin": linkedin_match.group(0) if linkedin_match else "",
                "github": github_match.group(0) if github_match else "",
            },
            "education": ["Detected academic background" if has_education else "Add degree, institution, CGPA, and graduation year"],
            "experience": ["Detected work/internship experience" if has_experience else "Add internships, freelance work, or open-source contributions"],
            "projects": ["Detected project section" if has_projects else "Add 2–3 technical projects with tech stack and impact metrics"],
            "technicalSkills": found_tech,
            "softSkills": found_soft or ["Problem Solving", "Teamwork"],
            "certifications": ["Detected certifications" if has_certs else "None detected"],
            "wordCount": len(clean.split()),
        },
        "sectionScores": {
            "contact": min(100, contact_score),
            "skills": skills_score,
            "impact": impact_score,
            "roleAlignment": role_alignment_score,
        },
        "missingKeywords": missing_keywords,
        "weakBullets": [
            "Avoid passive phrases like 'Worked on backend' — replace with 'Architected RESTful APIs handling 1k req/min with PostgreSQL indexing'."
        ] if metrics_count < 2 else [],
        "recommendations": recommendations,
    }


@app.get("/health")
def health():
    return {"status": "ok", "service": "RozgaarHub FastAPI ML Service"}


@app.post("/api/ml/parse-resume")
async def parse_resume(
    file: Optional[UploadFile] = File(default=None),
    raw_text: str = Form(default=""),
    target_role: str = Form(default="Full Stack Developer"),
    job_description: str = Form(default=""),
):
    text = raw_text.strip()
    filename = "pasted-resume.txt"
    if file is not None:
        filename = file.filename or "resume.pdf"
        content = await file.read()
        extracted = extract_text_from_bytes(filename, content)
        if extracted.strip():
            text = extracted

    if not text:
        return {"error": "Could not extract text from the uploaded file. Please try PDF, DOCX, or TXT."}

    result = analyze_resume_text(text, target_role=target_role, job_description=job_description)
    result["fileName"] = filename
    result["extractedTextPreview"] = text[:1200]
    return result


class PlacementInput(BaseModel):
    skills_count: int = 5
    projects_count: int = 2
    leetcode_solved: int = 0
    leetcode_rating: int = 0
    resume_ats_score: int = 60
    interview_avg_score: int = 65
    profile_completeness: int = 50
    target_role: str = "Full Stack Developer"


@app.post("/api/ml/predict-placement")
def predict_placement(payload: PlacementInput):
    skills_factor = min(100, payload.skills_count * 8)
    coding_factor = min(100, int(payload.leetcode_solved * 0.35 + (payload.leetcode_rating / 25)))
    resume_factor = min(100, max(20, payload.resume_ats_score))
    interview_factor = min(100, max(25, payload.interview_avg_score))
    projects_factor = min(100, payload.projects_count * 24 + 15)
    profile_factor = min(100, max(20, payload.profile_completeness))

    probability = int(
        round(
            skills_factor * 0.22
            + coding_factor * 0.22
            + resume_factor * 0.20
            + interview_factor * 0.20
            + projects_factor * 0.10
            + profile_factor * 0.06
        )
    )
    probability = max(18, min(95, probability))

    strengths: List[str] = []
    risks: List[str] = []
    next_actions: List[str] = []

    if resume_factor >= 75:
        strengths.append(f"Strong ATS-ready resume ({resume_factor}/100)")
    else:
        risks.append(f"Resume ATS score ({resume_factor}/100) needs stronger keyword alignment")
        next_actions.append("Run Resume Analyzer and incorporate missing role keywords")

    if coding_factor >= 65:
        strengths.append(f"Solid DSA problem-solving foundation ({payload.leetcode_solved} solved)")
    else:
        risks.append("Limited verified DSA practice on LeetCode")
        next_actions.append("Solve 3 medium DSA problems per week in Trees, Graphs, and DP")

    if interview_factor >= 70:
        strengths.append(f"Consistent mock interview performance ({interview_factor}/100)")
    else:
        risks.append("Mock interview readiness can be sharpened")
        next_actions.append("Complete 2 timed Technical + HR mock interviews this week")

    if not strengths:
        strengths.append("Active placement preparation profile on RozgaarHub")
    if not risks:
        risks.append("Maintain consistency across system design and company-specific drills")
    if not next_actions:
        next_actions.append(f"Apply to curated {payload.target_role} roles on the Job Board")

    target_companies = [
        {"tier": "High-Growth Startups", "fit": min(96, probability + 6), "examples": "Razorpay, Zepto, Postman, Early-Stage SaaS"},
        {"tier": "Product MNCs", "fit": min(94, probability), "examples": "Microsoft, Atlassian, Adobe, Intuit"},
        {"tier": "Enterprise & Consulting", "fit": min(98, probability + 10), "examples": "TCS Digital, Infosys SP, Accenture, Deloitte"},
    ]

    return {
        "probability": probability,
        "confidence": "high" if payload.leetcode_solved > 0 and payload.resume_ats_score > 0 else "medium",
        "disclaimer": "This placement readiness estimate is generated from your current profile signals using an analytical scoring model and is not a guarantee of placement.",
        "factors": {
            "skills": skills_factor,
            "codingPractice": coding_factor,
            "resumeQuality": resume_factor,
            "interviewPerformance": interview_factor,
            "projects": projects_factor,
            "profileCompleteness": profile_factor,
        },
        "strengths": strengths,
        "risks": risks,
        "nextActions": next_actions,
        "targetCompanies": target_companies,
    }
