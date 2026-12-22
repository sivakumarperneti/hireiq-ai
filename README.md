# HireIQ AI — Agentic Hiring & Recruiter Suite

An industry-standard, privacy-first **AI Hiring Agent** web app inspired by **VeraHire.ai**, **Flashfox.ai**, and **Zoho Recruit**. Works **out of the box with zero API key** using open AI endpoints (Pollinations OpenAI-compatible) plus a built-in local NLP fallback engine — and supports **Bring Your Own Key (BYOK)** for OpenAI, Google Gemini, Groq, OpenRouter, Anthropic Claude, DeepSeek, or custom/Ollama endpoints.

## Core Modules
- **Command Center:** Hiring funnel, score distribution charts, JD quality & bias status, and top shortlisted candidates.
- **JD Analyzer:** Paste or upload PDF/DOCX/TXT JDs to extract skills, seniority, salary bands, EEOC bias/inclusivity alerts, structured interview questions, a 100-pt JD quality score, and an AI-powered inclusive rewrite.
- **Boolean Search Builder:** Auto-synced from the JD with **Strict / Balanced / Broad** modes, synonym expansion, "Open to Work" boost, interactive chip editor, and 1-click Copy & Launch for LinkedIn Recruiter, Google X-Ray (LinkedIn & GitHub), Indeed, and Dice/Naukri.
- **Resume Screener & 100-Pt Scoring Engine:** Batch drag-and-drop PDF/DOCX/TXT upload or text paste with customizable 100-point rubric sliders, explainable point-by-point breakdowns, and inline resume evidence citations.
- **Candidates & ATS:** Leaderboard table + Kanban pipeline, multi-candidate side-by-side comparison matrix, candidate deep-dive drawer with Radar chart, notes, and CSV / Markdown Report / JSON exports.
- **AI Hiring Agent (Copilot):** Context-aware recruiter chat over the active JD, Boolean filters, and all screened candidates — with 1-click playbooks for Outreach Emails, 45-Min Interview Guides, Rejection Emails, Bias Audits, and Candidate Comparisons.

## Local Development
```bash
npm install
npm run dev
```

## Production Build
```bash
npm run build
```

Built for zero-config deployment on **Cloudflare Pages** (includes `public/_redirects` for SPA routing) and **GitHub Pages**.
